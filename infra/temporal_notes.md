# Temporal 学习笔记

---

## 一、定位与核心价值

### 一句话定位

**Temporal 是一个「持久化执行（Durable Execution）」工作流编排引擎。它的核心承诺是：只要业务逻辑写进 Workflow，哪怕中间发生进程崩溃、机器宕机、网络中断或发版重启，代码最终也一定会从断点处继续执行完。**

### 与 Celery、Airflow 的区别：可靠性边界不同

任何多步骤业务流程都包含两部分：**单步任务的执行**，以及**步骤之间的衔接逻辑**（上一步结果是什么、当前走到哪、下一步做什么）。三类框架的本质差异，在于把「可靠性」做到了哪一层：

- **Celery（任务队列）**：只保证「单个任务」会被投递和重试，但步骤之间的衔接逻辑留在业务进程的内存里。一旦进程在两步之间崩溃，没有任何组件知道还有一条流程停在半路。想要整条链路可靠，业务方只能自己建状态表、写定时扫描脚本来推进——相当于手写一个简陋版 Temporal。
- **Airflow（批处理 DAG 调度器）**：比 Celery 多管了一层粗粒度的流程状态——DAG Run 会记录每个节点是否成功，失败后可以从断点重跑。但它要求流程必须预先画成静态 DAG，设计初衷是定时离线批处理；像「等待一个外部回调再继续」「运行时动态决定循环次数」「流程挂起等待几个月」这类场景，都不在它的模型之内。
- **Temporal（持久化工作流引擎）**：把程序完整的运行时状态持久化下来——代码执行到哪一行、局部变量的值、收到过哪些外部事件，全部可以通过**事件历史（Event History）**精确重建。衔接逻辑本身就是普通的业务代码，因此可靠性覆盖了整条流程：支持顺序、并发、循环、条件分支以及长达数月的等待。

以「扣款 → 等待发货（最长 7 天）→ 发送确认邮件」为例：
- 在 **Celery** 里，三个任务各自都能重试，但「扣款后要等发货、发货后要发邮件」这条主线状态没人保管；
- 在 **Airflow** 里，很难自然地表达「阻塞等待最长 7 天的外部异步事件」；
- 在 **Temporal** 里，这就是一段普通代码：`await` 等 7 天期间不占用任何 Worker 内存或线程资源，哪怕中间服务重启、发版、机器迁移，恢复后依然能从原地继续往下走。

| 对比维度 | Temporal | Celery（任务队列） | Airflow（批处理 DAG） |
| --- | --- | --- | --- |
| **可靠性边界** | 整条业务流程（代码位置、变量、事件全可恢复） | 单个异步任务（支持重试） | 静态 DAG 的节点状态 |
| **衔接逻辑位置** | 直接写在 Workflow 代码中，随事件历史持久化 | 分散在业务进程内存或自建状态表中 | 预先编排好的静态 DAG 定义 |
| **故障恢复方式** | 重放事件历史，重建状态后继续执行 | 重试失败的单个任务 | 从失败的 DAG 节点重跑 |
| **长周期等待 / 外部事件** | 原生支持数周甚至数月的 Timer 与 Signal | 需业务方自行实现状态机与轮询 | 不擅长长周期阻塞与动态外部事件 |
| **流程编排方式** | 用编程语言写逻辑（循环、分支、并发） | 任务链 / 回调组合 | 静态有向无环图（DAG） |

### 包含调度能力，但不止于调度

Temporal 具备定时触发、并发控制、速率限制、失败重试等调度能力，但它的目标不是「调度本身」，而是通过持久化调度来实现**业务流程必达**。

> **类比**：数据库内部有锁机制，但我们不会把数据库叫做「锁框架」——锁只是手段，可靠存储数据才是目的；同样，Temporal 包含任务调度机制，但调度只是手段，**保证分布式业务流程可靠跑完**才是目的。

---

## 二、系统架构：三个独立进程（以 Plaud 多文件总结为例）

理解 Temporal 最快的方式，不是死记抽象概念，而是直接对照真实生产系统来看。

在 Plaud 的**多文件总结（`ProjectNote`）**链路里，整套架构由 **Temporal 标准的三个独立进程（Server / Worker / Client）**，外加一个**独立部署的下游 AI 计算服务**共同组成。把业务网关也放进来，全局拓扑如下：

### 2.1 全局架构全景：抽象角色 vs Plaud 真实服务

```
前端请求
  │ POST /v1/project/create-task/{project_id}
  ▼
[plaud-api]（普通业务网关：鉴权 / 灰度，与 Temporal 无关）
  │
  ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                    Temporal 编排体系（K8s 集群内）                        │
│                                                                         │
│  ┌──────────────────────┐    gRPC     ┌──────────────────────────────┐  │
│  │  ① Client（发起方）   │ ──────────► │  ② Temporal Server（中枢）    │  │
│  │  plaud-file (Go)     │StartWorkflow│  plaud-temporal (官方镜像)    │  │
│  │                      │             │  :7233 gRPC / :8233 Web UI   │  │
│  │  - 校验、落库         │             │  - 持久化事件历史 (DB)        │  │
│  │  - 下单后秒回 200 OK  │             │  - 托管 Task Queue / 限流     │  │
│  └──────────────────────┘             │  - 路由 Signal / 管理超时     │  │
│             ▲                         └──────────▲──────────▲────────┘  │
│             │ HTTP 回调通知结果                   │          │           │
│             │                             gRPC 长轮询    gRPC Signal     │
│  ┌──────────┴───────────┐                        │          │           │
│  │  ③ Worker（编排执行） │ ◄──────────────────────┘          │           │
│  │  plaud-temporal-     │                                   │           │
│  │  backend (Go)        │                                   │           │
│  │                      │   HTTP POST（短请求，返回 202）     │           │
│  │  - 注册 Workflow/    │ ──────────────────┐               │           │
│  │    Activity          │                   ▼               │           │
│  │  - 完全无状态         │     ┌─────────────────────────────┴────────┐  │
│  └──────────────────────┘     │ ④ 下游 AI 服务 + 回调 Client          │  │
│                               │   plaud-project-summary (Python)     │  │
│                               │                                      │  │
│                               │   - 后台跑 5~10 min Agent 总结流程     │  │
│                               │   - 完成后以 Client 身份发 Signal 回调 │  │
│                               └──────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────┘
```

#### 各角色职责与真实服务映射

| Temporal 角色 | Plaud 对应服务 | 镜像 / 语言 | 核心职责（做什么） | 明确边界（不做什么） |
| :--- | :--- | :--- | :--- | :--- |
| **Temporal Server**（中枢） | `plaud-temporal`（deploy 子目录） | 官方镜像 `temporalio/server` | 事件历史持久化、Task Queue 调度、Signal 路由、定时器、全局限流 | **不执行任何业务代码** |
| **Worker**（编排执行器） | `plaud-temporal-backend` | 自建 Go 服务 | 长轮询拉任务；执行 `ProjectNoteWorkflow` 等流程代码与轻量 Activity | **不存任何内存状态**（完全无状态，随时可重启） |
| **Client**（发起方） | `plaud-file` | 自建 Go 服务 | 业务落库后调 `ExecuteWorkflow` 启动流程；可查 Query / 发 Signal | 不执行编排逻辑、不直连 Worker |
| **下游 HTTP 服务 + Client**（重计算 + 回调） | `plaud-project-summary` | 自建 Python 服务 | 接 Activity 的 HTTP POST 秒回 `202`；后台跑多文件 Agent 总结；完成后以 **Client** 身份发 `Signal` 回调 | **不是 Worker**（不注册 Workflow，不轮询 Task Queue） |
| *(非 Temporal 组件)* | `plaud-api` | 自建 Python 服务 | 统一业务网关，仅做鉴权、灰度与 HTTP 转发 | 与 Temporal 完全解耦 |

> **排雷：名字里有 `temporal` 不代表它是 Temporal Server**
>
> - **类比 MySQL**：`plaud-temporal`（官方镜像）≈ **MySQL 数据库本体**；`plaud-temporal-backend`（Worker）和 `plaud-file`（Client）≈ **连 MySQL 干活的两个业务后端**。没人会把业务后端叫「MySQL 本体」，同理 `plaud-temporal-backend` 只是 Worker，不是 Server。
> - **代码级区分依据**：
>   1. 用官方镜像 `temporalio/server` 启动 → **Server**；
>   2. 业务进程只导入 `client.Client` / `Client.Dial(...)` → **Client**（如 `plaud-file`、`plaud-project-summary`）；
>   3. 业务进程创建了 `worker.Worker` 并 `RegisterWorkflow(...)` → **Worker**（如 `plaud-temporal-backend`）。

---

### 2.2 从大架构层面建立三个核心认知

把上面的生产拓扑看透，就能建立起 Temporal 最关键的三个架构级认知，并与后面章节的机制串成一条线：

#### 认知 1：Client 永不直连 Worker —— 把「接单」和「干活」彻底解耦

```
plaud-file (Client) ─── ❌ 不直接通信 ❌ ─── plaud-temporal-backend (Worker)
         │                                               ▲
         └──── StartWorkflow (gRPC) ──► Temporal Server ──┘ (长轮询拉任务)
```

* **业务侧秒回**：`plaud-file` 调一次 `ExecuteWorkflow`（本质就是发一次 gRPC，让 Server 写 DB + 入队），毫秒级就能给前端返回 `200 OK`，即使瞬间涌入 100 个多文件总结请求，也由 Server 队列削峰（详见第七节）。
* **运维侧无感**：`plaud-temporal-backend` 挂了、发版滚动重启、横向扩 10 个 Pod，上游 `plaud-file` 完全无感，任务安全躺在 `Temporal Server` 数据库里，等健康 Worker 拉走继续执行。

#### 认知 2：Go 编排层与 Python AI 层解耦 —— 为什么多出一个「下游服务 + Signal」？

在很多纯 Temporal 入门示例里，耗时逻辑是直接写在 Worker 的 Activity 里的。但 Plaud 生产中把**流程编排**和**AI 重计算**拆成了两个独立服务：

1. **组织与语言边界**：后端基础架构用 **Go** 统一维护一个多业务共享的 Worker 集群（`plaud-temporal-backend`，同时托管 OCR、Overview、ProjectNote、TranscriptCompress 四条工作流）；AI Agent 团队用 **Python** 独立维护 `plaud-project-summary`，直接复用现有 Python 生态与 K8s HTTP 服务治理（鉴权、灰度、监控），不需要在 Python 侧另维护一套 Temporal Worker 集群。
2. **极简跨语言契约**：Go Client → Go Worker → Python AI 三方不共享代码库，仅靠 `Workflow Type` + `Task Queue` + `task_id`（复用作 `workflow_id`）+ JSON Payload 即可协作（详见 5.2 与 8.2 节）。
3. **同一进程兼任“下游 + Client”**：`plaud-project-summary` 既是被 Activity 触发的 HTTP 服务端，在后台跑完 5–10 分钟多文件总结后，又反向作为 **Temporal Client** 拿着 `workflow_id` 发 `Signal` 回调，唤醒主流程执行下游通知。

#### 认知 3：看清可靠性边界 —— 「HTTP 202 + Signal」的代价与演进联系

从大架构视角看清各进程边界后，一个非常关键的**可靠性盲区**也会浮现出来：

```
Temporal 原生管控半径（超时 / 心跳 / 自动重试 / 自愈）
◄──────────────────────────────────►
[Client] ──► [Server] ◄──► [Go Worker] ──HTTP 202──► [Python AI Pod（管控盲区）]
                                                            │
                                                     5~10 min 后发 Signal
```

* **优势**：Go Worker 的 Activity 发完 HTTP POST 拿到 `202 Accepted` 就立刻结束，Workflow 靠 `wait_condition` 挂起等 `Signal`，**0 Worker 内存/协程占用**。
* **代价**：一旦 HTTP 返回 `202`，Temporal 就认为触发 Activity 已经成功结束，**实时感知不到 Python Pod 是否在跑第 1 分钟时 OOM 宕机**——如果宕机，只能干等到 Workflow 的 `wait_condition` 整体超时（5–10 分钟）才能兜底重跑。
* **演进方向（衔接 6.4 节 `Activity Heartbeat`）**：如果长耗时 AI 任务需要**秒级 OOM 感知、进度断点续传、任务中途取消**，架构上有两条原生演进路径：
  1. **原生 Python Worker + Heartbeat**：把 `plaud-project-summary` 直接做成 Python Temporal Worker，长耗时总结放进 Activity 里定期打 `activity.heartbeat(progress)`；
  2. **Async Activity Completion + 外部 Heartbeat**：保持 Go Worker 触发 + Python 独立部署不变，但传递 `task_token` 替代 `Signal`，由 Python 服务定时向 Server 上报外部 Heartbeat 并最终 `complete`。

### 2.3 Namespace：逻辑隔离空间

类似 Kubernetes 的 Namespace，同一个 Temporal Server 上可以通过 Namespace 隔离不同环境或业务线的工作流：

```text
┌────────────────────────────────────────────────────────┐
│                    Temporal Server                     │
├─────────────────┬──────────────────┬───────────────────┤
│    "default"    │   "production"   │    "backend-ai"   │
│   (本地/测试)    │    (通用生产)     │   (AI 业务线专用)  │
└─────────────────┴──────────────────┴───────────────────┘
```

- **完全隔离**：不同 Namespace 下的 Workflow 互不可见；
- **ID 可复用**：相同的 `workflow_id` 可以在不同 Namespace 下同时存在；
- **默认值**：连接 Server 时如果不指定，默认使用 `"default"`。


---

## 三、核心概念与官方写法教程（结合 Plaud 生产案例）

Temporal 的日常开发围绕 **Workflow、Activity、Worker、Task Queue、Signal、Query** 六个核心概念展开（新版本 SDK 还提供了带返回值的同步交互 `Update`）。

为了让抽象概念直接对应到真实工程，本节以 **Plaud 的「项目摘要生成（`ProjectNoteWorkflow`）」** 为主线场景，用官方 Python SDK 语法串联演示所有概念，并在每个小节标注它在 Plaud 生产环境（Go Client + Go Worker + Python 下游 AI 服务）中的实际位置：

> **主线场景速览**：用户提交摘要任务 → `plaud-file`（Client）启动 `ProjectNoteWorkflow` → `plaud-temporal-backend`（Worker）调度 Activity 通知 `plaud-project-summary`（下游 AI 服务）→ 下游异步跑完 LLM 摘要后，通过 **Signal** 把结果回传给 Workflow → Worker 收到 Signal 后回调 `plaud-file` 更新状态。

### 3.1 Activity —— 实际干活的单元（I/O 与副作用）

**是什么**：所有与外部世界交互的操作——比如发 HTTP 请求、读写数据库、调用大模型、读写文件、生成随机数——都必须放在 Activity 里。

**为什么必须拆分**：Workflow 代码在故障恢复时会被反复重放（见第四节），不能重复发出真实外部请求；而 Activity 的执行结果会被持久化到事件历史中，重放时直接复用历史结果，不会真正再次执行。

| 对比维度 | Workflow（编排层） | Activity（执行层） |
| --- | --- | --- |
| **确定性要求** | 必须严格确定性 | **不要求**（可自由执行 I/O、随机数、获取当前时间） |
| **失败恢复方式** | 重放事件历史重建状态 | 按 `RetryPolicy` 重新执行函数 |
| **典型耗时** | 几秒到几个月 | 尽量短；若耗时较长，需配合 Heartbeat（心跳） |
| **超时配置** | 非必须 | **必须**至少设置 `start_to_close_timeout` 或 `schedule_to_close_timeout` |

**Python 示例（对应 Plaud 的下游触发与上游回调两个动作）：**

```python
# activities.py
import aiohttp
from temporalio import activity

@activity.defn
async def call_project_note_ai(workflow_id: str, payload: dict) -> str:
    """触发下游 Python AI 服务：提交异步摘要任务。"""
    async with aiohttp.ClientSession() as session:
        async with session.post(
            payload["downstream_url"],
            json={**payload, "workflow_id": workflow_id},  # 透传 workflow_id，方便下游发 Signal 回调
        ) as resp:
            resp.raise_for_status()
            return await resp.text()  # 下游快速返回 202 Accepted

@activity.defn
async def callback_upstream(callback_url: str, result: dict) -> None:
    """摘要生成完成后，回调通知业务入口服务（plaud-file）更新任务状态。"""
    async with aiohttp.ClientSession() as session:
        async with session.post(callback_url, json=result) as resp:
            resp.raise_for_status()
```

> **在 Plaud 生产中的对应**：这两个函数对应 `plaud-temporal-backend`（Go）里 `internal/activity/*.go` 中的 `CallProjectNoteAIActivity` 和 `CallbackUpstream`——注意 `call_project_note_ai` 请求下游时必须把 `workflow_id` 带过去，否则下游跑完后不知道该向哪个 Workflow 实例发 Signal。
>
> **长耗时任务选型：什么时候用「异步 + Signal」，什么时候用「Heartbeat 心跳」？**
> - **能改造成异步回调的，优先用「Activity 秒回 + Signal」**（如 Plaud 的 `ProjectNoteWorkflow`）：Activity 发完请求收到 `202` 就结束，立刻释放 Worker 槽位，不怕 Worker 重启，耗时 5~10 分钟的等待完全交给 Server 持久化挂起。
> - **改不了异步回调的场景，才需要长耗时 Activity + `activity.heartbeat()`**：① **重活就在 Worker 本地跑**（如 FFmpeg 转码、大文件分片处理），没有下游服务能帮你发 Signal；② **第三方接口不支持回调**，Activity 里只能轮询等待结果；③ **注意 Python 的 `async def` 并不算解耦**：只要 Activity 函数还没 `return`，它就依然占着 Worker 的并发槽位，且一旦 Worker 崩溃，没有 `heartbeat_timeout` 就得干等到整个 `start_to_close_timeout` 结束才能重试，也没法通过 `heartbeat_details` 做断点续传。

---

### 3.2 Workflow —— 确定性的流程编排器

**是什么**：用代码定义业务流程先后顺序、分支、等待和异常处理逻辑的类。

**核心铁律：Workflow 必须保持确定性（Deterministic）。** 同样的输入配合同样的事件历史，无论何时重放，代码走过的分支和发出的指令序列必须完全一致。

**Python 示例（`ProjectNoteWorkflow` 简化版）：**

```python
# workflows.py
from datetime import timedelta
from temporalio import workflow
from temporalio.common import RetryPolicy

# 沙箱透传：Workflow 运行在隔离沙箱中，导入 Activity 或 Pydantic 等数据模型时需使用此上下文
with workflow.unsafe.imports_passed_through():
    from activities import call_project_note_ai, callback_upstream

@workflow.defn(name="ProjectNoteWorkflow")
class ProjectNoteWorkflow:
    def __init__(self) -> None:
        self._ai_result: dict | None = None

    @workflow.run
    async def run(self, payload: dict) -> dict:
        # 1. 触发下游 AI 服务（Activity 必须设置超时）
        await workflow.execute_activity(
            call_project_note_ai,
            args=[workflow.info().workflow_id, payload],
            start_to_close_timeout=timedelta(seconds=30),
            schedule_to_close_timeout=timedelta(minutes=5),
            retry_policy=RetryPolicy(
                maximum_attempts=3,
                initial_interval=timedelta(seconds=1),
                maximum_interval=timedelta(seconds=10),
                backoff_coefficient=2.0,
            ),
        )

        # 2. 挂起等待下游 AI 服务通过 Signal 回传摘要结果（不占 Worker 内存）
        await workflow.wait_condition(lambda: self._ai_result is not None)

        # 3. 拿到结果后，调度回调 Activity 通知 plaud-file
        await workflow.execute_activity(
            callback_upstream,
            args=[payload["callback_url"], self._ai_result],
            start_to_close_timeout=timedelta(seconds=30),
        )
        return self._ai_result

    @workflow.signal(name="project-note-result")
    async def on_project_note_result(self, result: dict) -> None:
        self._ai_result = result

    @workflow.query
    def get_status(self) -> str:
        return "completed" if self._ai_result is not None else "waiting_ai_result"
```

> **在 Plaud 生产中的对应**：对应 `plaud-temporal-backend` 的 `internal/workflow/*.go` 中的 `ProjectNoteWorkflow`。流程完全一致：**发请求给下游 → 阻塞等 `"project-note-result"` Signal → 收到结果后回调 `plaud-file`**。

**Workflow 类常用结构说明：**

| 成员 | 是否必需 | 作用 |
| --- | --- | --- |
| `@workflow.defn` | 必须（1 个） | 声明 Workflow 类，可用 `name=...` 指定跨服务契约名（默认类名） |
| `@workflow.run` | 必须（仅 1 个） | Workflow 的主入口方法 |
| `__init__` | 可选 | 初始化实例状态；有 Signal/Query 时用来存放状态字段 |
| `@workflow.signal` | 可选（0~N 个） | 接收外部异步信号并修改 Workflow 状态（可用 `name=...` 显式命名） |
| `@workflow.query` | 可选（0~N 个） | 只读查询当前状态，**严禁修改状态或调度 Activity** |

#### 确定性编码禁忌与替代 API

在 `@workflow.defn` 类内部，不能使用会随运行环境或重放时刻变化的标准库 API，而应改用 Temporal SDK 提供的确定性版本：

```python
# ❌ 错误：重放时系统时间、随机数都会变，导致 NondeterminismError
if random.random() > 0.5: ...
if datetime.now().hour > 12: ...
time.sleep(30)

# ✅ 正确：使用 Temporal 提供的确定性 API（结果会记录或由历史时间驱动）
if workflow.random().random() > 0.5: ...
uid = workflow.uuid4()
now = workflow.now()
await workflow.sleep(timedelta(seconds=30))
```

#### 为什么导入 Activity 要包一层 `imports_passed_through()`？

简单来说，**这是 Python SDK 的「防呆安检门」导致的误伤与放行机制**：

1. **安检门（沙箱）的作用**：Temporal 规定 Workflow 里不能干发 HTTP、连数据库、修改全局变量这些事。Python SDK 很贴心，跑 Workflow 时会自动加一层沙箱「安检」，凡是 `workflows.py` 里 `import` 进来的模块，它都要检查一遍；一旦发现里面用了 `aiohttp`、线程锁或全局变量，就直接报错拦截。
2. **尴尬的误伤**：为了在 `workflows.py` 里写 `execute_activity(call_project_note_ai, ...)`，你不得不 `from activities import call_project_note_ai`。但 `activities.py` 偏偏就 `import aiohttp`（毕竟 Activity 就是干发请求这种脏活累活的）！如果不加处理，安检门就会误以为你想在 Workflow 里发 HTTP，直接报错拦住你（Pydantic 等第三方库也常因内部用了全局缓存/锁被误伤）。
3. **放行通行证**：写上 `with workflow.unsafe.imports_passed_through():`，相当于跟安检门打个招呼：**「这些模块（Activity 定义、数据模型）我只拿来引用名字和类型，不会在 Workflow 里乱调，直接放行、别逐行检查和反复加载了。」** 名字里带 `unsafe` 是在提醒你：放行之后就靠你自觉遵守确定性规则了。

（注：Go 是编译型静态语言，没有这种动态 `import` 沙箱，所以 Plaud 的 Go 代码里不需要写这一步。）

---

### 3.3 Worker —— 无状态任务执行器

**是什么**：长期运行的后台进程，通过 gRPC 长轮询从 Server 的指定 Task Queue 拉取任务，并执行自己注册过的 Workflow / Activity 代码。

**核心特性**：**完全无状态**。一个 Worker 可以注册多种 Workflow 和 Activity（代表它「具备这些能力」）；任意 Worker 宕机，Server 会自动把后续任务派给同队列的其他 Worker。

**Python 示例（监听 `plaud-project-note-tasks` 队列）：**

```python
# worker.py
import asyncio
from temporalio.client import Client
from temporalio.worker import Worker

from activities import call_project_note_ai, callback_upstream
from workflows import ProjectNoteWorkflow

async def main() -> None:
    client = await Client.connect("localhost:7233", namespace="backend-ai")

    worker = Worker(
        client,
        task_queue="plaud-project-note-tasks",
        workflows=[ProjectNoteWorkflow],
        activities=[call_project_note_ai, callback_upstream],
    )

    await worker.run()  # 持续运行：长轮询拉取任务 → 执行 → 上报结果

if __name__ == "__main__":
    asyncio.run(main())
```

**Go SDK 等价写法（即 `plaud-temporal-backend` 的真实写法）：**

```go
w := worker.New(temporalClient, "plaud-project-note-tasks", worker.Options{
    MaxConcurrentActivityExecutionSize:     20,
    MaxConcurrentWorkflowTaskExecutionSize: 10,
})
w.RegisterWorkflow(ProjectNoteWorkflow)
w.RegisterActivity(CallProjectNoteAIActivity)
w.RegisterActivity(CallbackUpstream)
err := w.Run(worker.InterruptCh())
```

> **在 Plaud 生产中的对应**：整个 `plaud-temporal-backend` 服务就是一个 Worker 宿主进程。它在 `internal/registry/registry.go` 中声明了 `ocr`、`overview`、`project_note`、`transcript-compress` 四组 Worker 配置，启动时分别连接对应的 Task Queue 开始拉取任务。

---

### 3.4 Task Queue —— 连接 Server 与 Worker 的队列

**是什么**：Server 向 Worker 派发任务的逻辑通道，通过字符串名称匹配。

**核心规则：**
1. 一个 `Worker` 实例只监听**一个** Task Queue（若业务需要隔离队列，可以在同一个进程里启动多个 `Worker` 实例）；
2. 多个 Worker Pod 可以监听**同一个** Task Queue，实现天然的水平扩展与负载均衡；
3. Client 启动 Workflow 时传的 `task_queue` 必须和 Worker 注册的完全一致，否则任务会一直停留在队列中无人消费。

> **在 Plaud 生产中的对应**：Plaud 按业务线拆分独立队列——`plaud-ocr-tasks`、`plaud-overview-tasks`、`plaud-project-note-tasks`、`plaud-transcript-compress-tasks`。这样即便某个时刻涌入大量 OCR 任务，也不会挤占 ProjectNote 的 Worker 槽位与限流配额。

#### 为什么 Temporal 不依赖 Kafka 等外部 MQ？

Temporal Server 内部自带由**持久化存储 + Matching 服务 + gRPC 长轮询**构成的 Task Queue，好处有三点：
- **事务原子性**：写入事件历史（比如 `WorkflowExecutionStarted`）与在 Task Queue 中生成下一个待办任务，在同一个数据库持久化流程内完成，省去了业务方自己写「本地事务 + 发 Kafka（Outbox 模式）」的复杂度；
- **同步直达（Sync Match）**：如果刚好有空闲 Worker 在长轮询等待，Matching 服务直接把任务交给它，连数据库队列查询都能跳过，延迟极低；
- **精确派发**：由 Server 控制任务租约（Lease），同一时刻一个任务只会派发给一个 Worker，超时未响应自动重新放回队列。

---

### 3.5 Signal 与 Query —— 与运行中的 Workflow 交互

#### Signal：外部向 Workflow 异步发消息

**是什么**：外部调用方或下游服务向正在运行的 Workflow 发送数据或事件。它是**单向、异步、持久化**的（会被写入事件历史）。

发 Signal 只需知道两件事（**不需要**知道 Task Queue，Server 会根据 `workflow_id` 直接路由）：
- **`workflow_id`**：目标 Workflow 实例的唯一 ID（在 Plaud 中直接复用业务 `task_id`）；
- **Signal 名称 + 参数**：对应 `@workflow.signal` 装饰的方法名或指定的 `name`。

```text
plaud-project-summary ──(workflow_id + "project-note-result")──► Temporal Server ──(路由)──► ProjectNoteWorkflow
                                                                  (直接入事件历史，不走 Task Queue 指定)
```

**Python 发送与等待示例（对应 `plaud-project-summary` 回调 `ProjectNoteWorkflow`）：**

```python
# --- 发送端：下游服务 plaud-project-summary（Python）---
# 方式 A：跨服务异步回调（最常用）—— 只需要当初收到的 workflow_id（即 task_id）
client = await Client.connect("temporal-server:7233", namespace="backend-ai")
handle = client.get_workflow_handle(workflow_id)
await handle.signal("project-note-result", {"summary": "...", "status": "success"})

# 方式 B：如果是在同代码库刚启动完，可直接用返回的 handle + 方法引用发送
await handle.signal(ProjectNoteWorkflow.on_project_note_result, {"summary": "..."})
```

```python
# --- 接收端：ProjectNoteWorkflow 内部 ---
import asyncio
from datetime import timedelta

# 无限等待直到 Signal 写入 _ai_result
await workflow.wait_condition(lambda: self._ai_result is not None)

# 生产更推荐：带超时等待（SDK 原生支持 timeout 参数，超时抛出 asyncio.TimeoutError）
try:
    await workflow.wait_condition(
        lambda: self._ai_result is not None,
        timeout=timedelta(minutes=30),
    )
except asyncio.TimeoutError:
    # 超时兜底：比如标记失败并回调通知 plaud-file
    ...
```

> 等待 `wait_condition` 时，Workflow 不会丢弃或阻塞 Signal——收到的 Signal 会先进入事件历史并触发对应的 Signal Handler 更新状态，随后 `wait_condition` 重新求值并恢复执行。

#### Query：只读查询当前状态

**是什么**：同步获取运行中（或已结束）Workflow 内部状态的方式，**不修改状态、不写入事件历史**。

```python
# 调用方查看某条 ProjectNoteWorkflow 当前卡在哪一步
handle = client.get_workflow_handle("task-abc123")
status = await handle.query("get_status")
# 同代码库下也可类型安全调用：await handle.query(ProjectNoteWorkflow.get_status)
```

| 对比维度 | Signal | Query | Update（补充） |
| --- | --- | --- | --- |
| **目的** | 修改状态 / 触发推进 | 只读查询状态 | 修改状态并**同步拿返回值** |
| **是否持久化** | 是（写入事件历史） | 否（不写历史） | 是（写入事件历史） |
| **同步性** | 异步（发出即返回） | 同步（等待返回结果） | 同步（支持校验，等待处理结果） |

---

## 四、核心原理：事件重放与两种 Task

这是理解 Temporal 最关键的心智模型。

### 4.1 常见误解 vs 真实机制

很多人初学时会以为：「Workflow 启动后就一直驻留在某台 Worker 内存里，遇到 `await` 就挂起，等 Activity 做完了再从内存原位置唤醒。」

实际上，**Temporal 靠的是「事件历史（Event History）+ 重放（Replay）」**：

| 维度 | 错误理解（常驻内存） | 真实机制（事件重放重建） |
| --- | --- | --- |
| **状态真相在哪** | Worker 进程的内存里 | **Temporal Server 的事件历史数据库里** |
| **挂起等待时** | 协程占着 Worker 内存等几个月 | 内存可随时释放，Server 里只留几条事件记录 |
| **换机器 / 崩溃后** | 内存丢失，流程直接中断 | 任意一台新 Worker 拉取事件历史，**从头重放代码快进到当前位置** |

```text
Workflow Task #1                    Workflow Task #2（可能已被调度到另一台 Worker）
       │                                   │
       ▼                                   ▼
┌─────────────┐                     ┌─────────────┐
│ 创建实例     │                     │ 创建新实例   │
│ 从头执行代码 │                     │ 从头执行代码 │
│ 遇到 await  │                     │ 匹配历史跳过 │ ← 第一个 await 直接复用历史结果
│ 生成 Command│                     │ 继续向下执行 │
│ 结束本轮决策 │                     │ 遇到新 await │
└─────────────┘                     └─────────────┘
```

> **类比**：这就像**游戏存档回放**——关掉游戏再重开（甚至换台电脑），引擎读取你的操作存档（Event History）快速重放一遍，瞬间恢复到之前的进度和背包状态，然后由你接着往下玩。
>
> **工程性能优化补充（Sticky Execution）**：为了避免每走一步都要从第 1 行重新跑一遍，Worker 实际上会在本地内存中缓存近期活跃的 Workflow 实例（Sticky Cache），Server 也会优先把后续任务发给上次处理它的那台 Worker。**只有当缓存淘汰、Worker 重启或任务漂移到别的 Worker 时，才会真正触发全量历史重放。** 但在写代码时，你必须始终按照「随时都会全量重放」的确定性标准来写。

### 4.2 两种 Task 与完整时间线

Worker 内部有两套独立的轮询器（Poller），分别处理两种截然不同的任务：

| 对比维度 | Workflow Task（决策任务） | Activity Task（执行任务） |
| --- | --- | --- |
| **Server 下发什么** | 该 Workflow 的事件历史 | 具体的 Activity 函数名与入参 |
| **Worker 做什么** | 重放/推进 Workflow 代码，决定下一步干嘛 | 真正执行具体的业务函数（HTTP、DB 等） |
| **产出结果** | 一组 **Command**（如调度某 Activity、启动 Timer、结束 Workflow） | Activity 的返回值或异常 |
| **耗时特征** | 毫秒级（纯内存逻辑计算） | 秒级到分钟级（含外部 I/O） |

**什么会触发一个新的 Workflow Task？**
1. Workflow 刚被启动（`WorkflowExecutionStarted`）；
2. 某个 Activity 执行成功或彻底失败；
3. 收到了外部发来的 `Signal` 或 `Update`；
4. `workflow.sleep` / `wait_condition` 的定时器（Timer）到期。

**一次完整执行时间线：**

```text
Client 启动 Workflow
  │
  ▼
[Workflow Task #1] 历史: [Started]
  └─ 从头运行到第 1 个 await execute_activity(...)
  └─ 上报 Command: ScheduleActivityTask ──► 暂停等待
  │
  ▼
[Activity Task #1] 执行 HTTP POST 调下游服务
  └─ 返回 task_id ──► 写入历史: ActivityTaskCompleted{task_id}
  │
  ▼
[Workflow Task #2] 历史: [Started, ActivityScheduled, ActivityCompleted{task_id}]
  └─ 重放：第 1 个 await 直接命中历史，拿到 task_id，不重新发 HTTP
  └─ 继续走到 await wait_condition(...) ──► 再次暂停（不占 Worker 槽位）
  │
  ... 经过 5 分钟（期间 Worker 重启也完全不影响） ...
  │
  ▼
外部发来 Signal ──► 写入历史: WorkflowExecutionSignaled{data}
  │
  ▼
[Workflow Task #3] 历史: [...前面事件..., Signaled{data}]
  └─ 重放跳过前面步骤，执行 @workflow.signal 更新状态
  └─ wait_condition 条件满足，继续走到下一个 Activity 或 return 结束！
```

---

## 五、Client 调用方式与 `start_workflow` 底层流程

### 5.1 启动方法与跨语言差异（Python vs Go）

很多人在同时看 Python 教程和 Go 生产代码时容易混淆 `execute_workflow` 和 `ExecuteWorkflow`，两者的阻塞行为其实完全不同：

| 语言 SDK | 异步启动（发完即返回句柄） | 同步阻塞等待最终结果 |
| --- | --- | --- |
| **Python SDK** | `handle = await client.start_workflow(...)` | `res = await client.execute_workflow(...)`（等价于 `start_workflow` + `await handle.result()`） |
| **Go SDK** | `we, err := c.ExecuteWorkflow(...)`（**立即返回** `WorkflowRun` 句柄，不调用 `.Get()` 就不会阻塞！） | `err = we.Get(ctx, &res)` |

### 5.2 类型安全调用 vs 跨服务字符串调用

```python
# ✅ 风格 1：同代码库内，直接引用方法（IDE 补全、类型检查、重构安全）
handle = await client.start_workflow(
    ProjectNoteWorkflow.run,
    payload,
    id="task-abc123",
    task_queue="plaud-project-note-tasks",
)

# ✅ 风格 2：跨服务或跨语言调用（无法 import 对方代码，靠字符串契约约定）
handle = await client.start_workflow(
    "ProjectNoteWorkflow",             # 必须与 Worker 端注册的 Workflow Type 完全一致
    payload,                           # 跨语言建议使用可 JSON 序列化的 dict / struct
    id="task-abc123",
    task_queue="plaud-project-note-tasks",
)
```

在 Plaud 生产中，`plaud-file`（Go）就是用「字符串契约」风格启动 `plaud-temporal-backend`（Go Worker）里的 `ProjectNoteWorkflow`：

```go
// plaud-file 中的启动代码（调用 ExecuteWorkflow 后立即返回，不阻塞等 AI 跑完）
workflowOptions := client.StartWorkflowOptions{
    ID:        input.TaskID,                 // 复用业务 task_id 作为 workflow_id
    TaskQueue: "plaud-project-note-tasks",
}
_, err := temporalClient.ExecuteWorkflow(ctx, workflowOptions, "ProjectNoteWorkflow", input)
```

### 5.3 核心启动参数速查

```python
handle = await client.start_workflow(
    # === 1. 必传参数 ===
    ProjectNoteWorkflow.run,           # Workflow 引用或字符串名称（即 Workflow Type）
    payload,                           # 单参数直接传；多参数用 args=[a, b]
    id="task-abc123",                  # Workflow ID：业务唯一标识，建议复用业务单号/任务 ID
    task_queue="plaud-project-note-tasks",  # 必须与目标 Worker 监听的队列一致

    # === 2. 超时控制（一般业务可不设，按需兜底） ===
    execution_timeout=timedelta(days=1),   # 整体上限（含所有重试与 Continue-As-New）
    run_timeout=timedelta(hours=12),       # 单次 Run 的执行上限
    task_timeout=timedelta(seconds=10),    # 单次 Workflow Task 决策超时（默认 10s）

    # === 3. 重试与 ID 冲突策略 ===
    retry_policy=RetryPolicy(...),         # Workflow 级别重试策略（默认不重试）
    id_reuse_policy=WorkflowIDReusePolicy.ALLOW_DUPLICATE_FAILED_ONLY,

    # === 4. 可观测性与高级特性 ===
    memo={"user_id": "u_001"},             # 非索引元数据（Web UI 详情可见）
    search_attributes=...,                 # 可在 Web UI / API 中按条件检索的索引字段
    start_delay=timedelta(minutes=5),      # 延迟启动
    request_eager_start=True,              # 若同进程有本地空闲 Worker，跳过首轮队列调度以降低延迟
)
```

> **区分 `Workflow Type` 与 `Workflow ID`**：
> - `Workflow Type` 相当于**类 / 模板**（例如 `ProjectNoteWorkflow`）；
> - `Workflow ID` 相当于**对象实例 ID**（例如 `task-abc123`）。
> 启动时需要「Type + ID + Task Queue」；而后续发 Signal 或查 Query，只需要 `Workflow ID` 即可。

### 5.4 调用 `start_workflow` 时底层发生了什么？

1. **Client 只发一次 gRPC**：调用 `start_workflow`（或 Go 的 `ExecuteWorkflow`）时，Client 既不连接 Worker，也不直接操作队列，只是向 Server 发送一个 `StartWorkflowExecution` gRPC 请求。
2. **Server 事务落库**：Server 收到请求后，在一个原子事务中完成：写入执行记录 → 追加首条 `WorkflowExecutionStarted` 事件 → 在目标 Task Queue 中生成第 1 个 Workflow Task → 返回 `workflow_id` 和 `run_id`。
3. **Worker 长轮询消费**：Worker 在启动时就通过内置的 `PollWorkflowTaskQueue` / `PollActivityTaskQueue` gRPC 请求挂在 Server 上。没有任务时请求挂起（默认约 60 秒超时空返回并立即重连）；一旦有新任务，Server 瞬间把任务塞进挂起的响应里发给 Worker，做到毫秒级触发、零空闲轮询浪费。

---

## 六、超时配置与错误处理

### 6.1 默认重试差异：Activity 默认重试，Workflow 默认不重试

这是初学者最容易忽略的一点：

- **Activity 默认自带 `RetryPolicy`**：只要没配 `retry_policy`，Temporal 默认会按**指数退避（初始 1s，系数 2.0，上限 100s，无限次尝试）**一直重试，直到成功、触发超时或抛出不可重试错误。
- **Workflow 默认没有 `RetryPolicy`（`None`）**：如果 Workflow 代码抛出未捕获的业务异常（`ApplicationError`），整个 Workflow 会直接标记为 Failed；而如果是普通代码 Bug（如 `ZeroDivisionError`、`TypeError`）或非确定性错误，它只会导致当前的 **Workflow Task** 失败并无限卡住重试——这样你修好代码发版重启 Worker 后，卡住的流程还能继续跑完而不会直接死掉！

### 6.2 Activity 重试与超时配置

```python
result = await workflow.execute_activity(
    call_project_note_ai,
    args=[workflow.info().workflow_id, payload],
    start_to_close_timeout=timedelta(seconds=30),   # 单次尝试的执行超时（最常用、强烈建议必设）
    schedule_to_close_timeout=timedelta(minutes=10),# 含排队 + 所有重试的总耗时上限
    retry_policy=RetryPolicy(
        maximum_attempts=3,                         # 最多执行 3 次（首次 + 2 次重试）
        initial_interval=timedelta(seconds=1),
        maximum_interval=timedelta(seconds=10),
        backoff_coefficient=2.0,
        non_retryable_error_types=["ValueError"],   # 遇到此类异常直接放弃重试
    ),
)
```

### 6.3 区分「可重试故障」与「不可重试业务错误」

遇到参数非法、数据不存在、第三方明确返回 400 Bad Request 等情况时，继续重试毫无意义，应显式抛出 `non_retryable=True` 的 `ApplicationError`：

```python
from temporalio.exceptions import ApplicationError

# 遇到永久性业务错误，立即终止当前 Activity（不再按 RetryPolicy 重试）
raise ApplicationError(
    "Invalid project payload",
    type="InvalidPayloadError",
    non_retryable=True,
)
```

| 异常类型 | 典型场景 | 推荐处理 |
| --- | --- | --- |
| **瞬时故障** | 网络抖动、下游 502/503、限流 429 | 直接抛出普通异常，交给 `RetryPolicy` 自动指数退避重试 |
| **永久错误** | 参数校验失败、权限不足、资源不存在 | 抛出 `ApplicationError(..., non_retryable=True)` 立即失败，可在 Workflow 中 `try...except` 做补偿 |

### 6.4 长任务保活、断点续传与取消：Activity Heartbeat

对于耗时数分钟以上的长 Activity，仅靠 `start_to_close_timeout` 不够——Worker 跑第 1 分钟就 OOM 宕机时，Server 必须傻等到总超时（如 10 分钟）才会重调度。Temporal 原生提供 **`Activity Heartbeat`** 解决三大问题：

1. **秒级故障感知**：配置 `heartbeat_timeout`（如 30s），执行期间定期上报心跳；一旦 Pod OOM 或僵死断心跳，Server 30 秒内即判定超时并重调度到健康 Worker（SDK 内部自带节流，默认约按 `heartbeat_timeout` 的 80% 合并发送，不会打爆 Server）。
2. **进度断点续传（Heartbeat Details）**：心跳可附带当前进度（如已完成的 section 索引），重试时新 Worker 读出上次进度接着跑，不必从头重算。
3. **取消信号传递通道**：Server 不会主动 push 取消给运行中的 Activity，而是**借下一次 Heartbeat 的响应把取消通知带回 Worker**——不打心跳的长 Activity 无法及时感知取消。

**两种落地方式：**

```python
# 方式 A：长逻辑直接跑在 Worker 的 Activity 内
@activity.defn
async def summarize_sections(sections: list[str]) -> list[str]:
    info = activity.info()
    start_idx = info.heartbeat_details[0] if info.heartbeat_details else 0  # 断点续跑
    results = []
    for i in range(start_idx, len(sections)):
        results.append(await run_llm(sections[i]))
        activity.heartbeat(i + 1)  # 保活 + 存进度 + 接收取消信号
    return results
```

```python
# 方式 B：Async Activity Completion（跨服务解耦 + 外部打心跳，对应 Plaud 演进路径）
# 1) Go/Python Worker 触发下游时传出 task_token 并标记异步完成（Go 返回 activity.ErrResultPending）
# 2) 下游 Python AI 服务按 task_token 定期打心跳并最终完成：
handle = client.get_async_activity_handle(task_token=task_token)
await handle.heartbeat("section 2/5 done")
await handle.complete(final_summary)
```

**长 Activity 的超时配置示例（区别于 6.2 节的短 HTTP 触发请求）：**

```python
result = await workflow.execute_activity(
    summarize_sections,
    sections,
    start_to_close_timeout=timedelta(minutes=10),
    schedule_to_close_timeout=timedelta(minutes=30),
    heartbeat_timeout=timedelta(seconds=30),
    retry_policy=RetryPolicy(maximum_attempts=3),
)
```

---

## 七、并发控制与全链路限流实战

### 7.1 调度与限流的本质

Temporal Server 从不主动向 Worker 「推（Push）」任务，全部由 Worker 按自己的消费能力「拉（Pull）」。因此，所谓的调度限流，本质上是 **Server 端的队列派发速率** 与 **Worker 端的本地并发槽位** 共同控制的结果。

### 7.2 常用 Worker 并发与限流参数

| 作用 | Go SDK (`worker.Options`) | Python SDK (`Worker(...)`) | 控制范围 |
| --- | --- | --- | --- |
| **单 Worker 同时跑多少 Activity** | `MaxConcurrentActivityExecutionSize` | `max_concurrent_activities` | Worker 本地并发槽位 |
| **单 Worker 同时处理多少 Workflow Task** | `MaxConcurrentWorkflowTaskExecutionSize` | `max_concurrent_workflow_tasks` | Worker 本地并发槽位 |
| **Activity 轮询协程/并发数** | `MaxConcurrentActivityTaskPollers` | `max_concurrent_activity_task_pollers` | Worker 本地拉取并发 |
| **Workflow 轮询协程/并发数** | `MaxConcurrentWorkflowTaskPollers` | `max_concurrent_workflow_task_pollers` | Worker 本地拉取并发 |
| **单 Worker 每秒最多启动 Activity 数** | `WorkerActivitiesPerSecond` | `max_activities_per_second` | Worker 本地限速 |
| **整条 Task Queue 每秒最多启动 Activity 数** | `TaskQueueActivitiesPerSecond` | `max_task_queue_activities_per_second` | **Server 侧全局限速**（多 Worker 共享） |

> **关键区别**：`max_concurrent_activities` 只限制单个 Worker 实例；而 `TaskQueueActivitiesPerSecond`（Python 为 `max_task_queue_activities_per_second`）由 **Temporal Server 全局强制执行**，即使你把 Worker 横向扩容到 10 个 Pod，整条队列每秒启动的 Activity 总数也不会超过这个上限。

### 7.3 全链路五层并发边界

在真实微服务链路中，Temporal 的配置只能管住「任务派发」这一段，下游服务依然需要自身兜底：

```text
   N 个业务请求同时涌入
            │
            ▼
┌──────────────────────────────────────────────────────────┐
│ ① Client 启动入队（不限流）                               │
│    start_workflow / Go ExecuteWorkflow 直接写库入队       │
└───────────────────────────┬──────────────────────────────┘
                            ▼
┌──────────────────────────────────────────────────────────┐
│ ② Worker 本地并发槽位（✅ Worker 配置可控制）             │
│    max_concurrent_activities / MaxConcurrentActivity...  │
└───────────────────────────┬──────────────────────────────┘
                            ▼
┌──────────────────────────────────────────────────────────┐
│ ③ 队列启动速率限制（✅ Worker / Server 配置可控制）        │
│    max_task_queue_activities_per_second（全局令牌桶）     │
└───────────────────────────┬──────────────────────────────┘
                            ▼
┌──────────────────────────────────────────────────────────┐
│ ④ 单次 HTTP 调用超时（✅ ActivityOptions 控制）           │
│    start_to_close_timeout / heartbeat_timeout            │
└───────────────────────────┬──────────────────────────────┘
                            ▼
┌──────────────────────────────────────────────────────────┐
│ ⑤ 下游服务内部资源保护（❌ 跨进程，需业务代码自行兜底）      │
│    例如调 LLM API 时使用 asyncio.Semaphore / 令牌桶       │
└──────────────────────────────────────────────────────────┘
```

### 7.4 实战演练：应对 100 个并发 LLM 摘要请求

假设前端瞬间发起 100 个项目摘要生成请求，下游 AI 服务调用的 LLM 有严格的 RPM/TPM 限制，不能并发轰炸：

1. **瞬间削峰接单（t = 0s）**：业务后端（Client）完成校验和落库后，连续 100 次调用 `ExecuteWorkflow`。每次只是一次轻量 gRPC，Server 落库入队后立即返回，前端几秒内全部收到 200 OK，毫无排队卡顿。
2. **毫秒级生成待办 Activity**：Worker 拉走这 100 个 Workflow Task，毫秒级重放决定「下一步要调下游 AI Activity」，于是队列里多了 100 个待执行的 Activity Task，此时 Workflow 全部挂起在 Server 数据库中，几乎不占 Worker 内存。
3. **按配额匀速放行**：假设 Worker 配置了 `MaxConcurrentActivityExecutionSize = 20` 和 `TaskQueueActivitiesPerSecond = 0.5`：Activity 按队列限速陆续启动；只有当同时执行的 Activity 占满 20 个槽位时，后续任务才需要等待槽位释放。
4. **下游兜底与槽位轮转**：槽位释放时机取决于 Activity 是否同步等待下游完成：
   - **同步等待 / 原生长 Activity**：Activity 返回时才释放槽位，后续任务再获得执行机会。
   - **HTTP 202 + Signal**（本例生产链路，见 8.2 节）：HTTP 触发 Activity 收到 202 返回时槽位就已释放，不会等到几分钟后的 Signal；Signal 推进的是 Workflow。下游后台真正的计算并发需要由 `asyncio.Semaphore(3)` 或额外配额控制，多进程部署还需考虑配额共享范围。
5. **全自动故障自愈**：如果期间某个 Activity 收到下游 500，按 `RetryPolicy` 自动重试；如果某个 Worker 崩溃，任务超时（默认 `task_timeout` 10s 或 Activity 超时）后自动回队由其他 Worker 接手，全程无需人工写一张 `pending_tasks` 表或定时扫表脚本。

---

## 八、生产落地全景（以 Plaud 为例）

前面几节用 `ProjectNoteWorkflow` 的代码片段拆解了各个概念的用法，这里把视角拉高到微服务全链路，把五个服务的职责、代码路径和完整交互串联成一张全景图。

### 8.1 服务清单与角色分工

| 服务 / 仓库 | 语言 | Temporal 角色 | 关键代码 / 配置位置 |
| --- | --- | --- | --- |
| `plaud-temporal`（部署仓库） | – | **Temporal Server**（官方镜像 + Helm Chart） | `deploy/plaud-temporal/temporal/values.yaml` |
| `plaud-temporal-backend` | Go | **Worker**（注册并执行所有 Workflow / Activity） | `main.go`、`internal/workflow/*.go`、`internal/activity/*.go`、`internal/registry/registry.go` |
| `plaud-file` | Go | **Client**（业务校验落库后启动 Workflow） | `pkg/temporal/client.go`、`services/project/note_task.go` |
| `plaud-project-summary` | Python | **下游 HTTP 服务 + Client**（跑完 AI 后发 Signal 回调） | `api/routers/temporal.py`、`api/services/result_handlers.py`、`common/temporal.py` |
| `plaud-api` | Python | 普通 API 网关（仅鉴权与转发，不直接连 Temporal） | `api/project/note/create_task.py` |

（注：生产环境使用独立 Namespace（如 `backend-ai`）来隔离不同业务线的工作流。）

### 8.2 完整调用链（以 `ProjectNoteWorkflow` 为例）

```text
前端
  │ POST /v1/project/create-task/{project_id}
  ▼
plaud-api (Python)
  │ 鉴权、灰度判断 → forward_to_plaud_file()
  ▼
plaud-file (Go · Client)
  │ 业务校验、落库
  │ ExecuteWorkflow("ProjectNoteWorkflow", payload, TaskQueue="plaud-project-note-tasks")
  │ ── gRPC ──► Temporal Server（写记录 + 入队，前端至此秒回 200）
  │
  │ ◄─ gRPC 长轮询 ─
plaud-temporal-backend (Go · Worker)
  │ 拉取 Workflow Task → 决定调度 CallProjectNoteAIActivity
  │ 拉取 Activity Task → 携带 workflow_id 发 HTTP POST 到下游
  ▼
plaud-project-summary (Python · 下游 + Client)
  │ 接收 /api/temporal/project-summary/process，立即返回 202 Accepted
  │ 后台耗时 5~10 分钟跑完 LLM 摘要（内部 Semaphore 限流）
  │ 通过 Signal "project-note-result" 把结果写回 Temporal Server
  │ ── gRPC Signal ──► Temporal Server
  │
  │ ◄─ gRPC 长轮询 ─
plaud-temporal-backend (Go · Worker)
  │ 收到 Signal → 重放恢复 Workflow → 调度 CallbackUpstream Activity
  │ ── HTTP POST ──►
plaud-file (/v1/project/note-callback)
  └─ 更新任务状态并通知用户
```

### 8.3 生产中的三个关键设计

1. **Workflow Type + Task Queue 作为跨语言契约**：启动方是 Go（`plaud-file`），Worker 是 Go（`plaud-temporal-backend`），下游回调是 Python（`plaud-project-summary`）。三方无法直接共享类定义，完全靠约定的 `Workflow Type` 字符串、`Task Queue` 名称以及 JSON Payload 结构协作。
2. **业务 ID 直接复用为 `workflow_id`**：把业务层的 `task_id` 设为 `workflow_id`，既能天然防重，又能让下游直接拿 `task_id` 发 Signal 回调，排查问题时也能直接在 Temporal Web UI 搜索 `task_id`。
3. **业务隔离的 Worker 注册表**：在 `plaud-temporal-backend` 的 `internal/registry/registry.go` 中，每个业务 Workflow 都绑定各自独立的 Task Queue，防止高负载业务互相拖垮：

```go
var Workers = []WorkerDef{
    {Name: "ocr",                 TaskQueue: "plaud-ocr-tasks",                 MaxConcurrentActivities: 20, Register: ...OCRWorkflow},
    {Name: "overview",            TaskQueue: "plaud-overview-tasks",            MaxConcurrentActivities: 20, Register: ...OverviewWorkflow},
    {Name: "project_note",        TaskQueue: "plaud-project-note-tasks",        MaxConcurrentActivities: 20, Register: ...ProjectNoteWorkflow},
    {Name: "transcript-compress", TaskQueue: "plaud-transcript-compress-tasks", MaxConcurrentActivities: 20, Register: ...TranscriptCompressWorkflow},
}
```

### 8.4 Python 入门 Demo 与生产代码的映射关系

如果对照常见的本地入门 Demo（`s1`–`s6` 示例文件）来理解这套生产架构，对应关系如下：

| 本地入门 Demo | 生产环境对应模块 |
| --- | --- |
| `temporal server start-dev` | `deploy/plaud-temporal/`（Helm Chart 部署的 Server + Web UI） |
| `s1_starter.py` | `plaud-file`（业务入口，作为 Client 启动 Workflow） |
| `s2_workflows.py` | `plaud-temporal-backend` 的 `internal/workflow/*.go` |
| `s3_activities.py` | `plaud-temporal-backend` 的 `internal/activity/*.go` |
| `s4_external_service.py` | `plaud-project-summary`（下游异步服务，处理完发 Signal） |
| `s5_worker.py` | `plaud-temporal-backend`（`main.go` + `internal/registry/registry.go`） |
| `s6_shared.py` | 各服务之间约定的 Payload Schema 与 `internal/types/*.go` |

---

## 九、核心要点速查

> 1. **Temporal 的本质**：把每一步执行结果持久化为 Server 端事件历史，靠确定性重放保证「业务流程一定能执行完」。
> 2. **三组件边界**：Client 永不直连 Worker，所有交互经过 Server；Worker 完全无状态，随时可崩溃替换。
> 3. **Workflow 与 Activity 分工**：Workflow 管编排，必须绝对确定性（时间/随机数/休眠必须用 `workflow.*` API）；所有 I/O 和副作用全放 Activity。
> 4. **事件重放模型**：虽然运行时会有 Sticky Cache 优化性能，但编写 Workflow 时必须假设每次唤醒都会从头重放历史。
> 5. **限流与削峰**：`start_workflow` 只负责事务入队秒回；靠 `TaskQueueActivitiesPerSecond` 控全局速率、`max_concurrent_activities` 控单机并发，并配合下游 Semaphore 保护内部资源。
> 6. **跨服务异步回调**：Activity 调下游时透传 `workflow_id`，下游完成后直接通过 `get_workflow_handle(workflow_id)` 发 Signal 推进流程。
