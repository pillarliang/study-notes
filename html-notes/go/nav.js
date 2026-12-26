(() => {
  const nav = {
    id: 'go',
    folderLabel: 'Learning Go',
    title: 'Learning Go (2nd Ed.)',
    subtitle: '逐章精读 · Go 1.27 校准',
    homeHref: '../index.html',
    homeLabel: '← 返回笔记总书架',
    searchPlaceholder: '查找本系列章节',
    unitLabel: '章',
    upcoming: 'Ch.13 标准库',
    groups: [
      {
        title: '《Learning Go (2nd Ed.)》',
        items: [
          {
            file: 'ch01-setting-up-go-environment.html',
            title: 'Ch.1 搭建 Go 开发环境与常用工具',
          },
          {
            file: 'ch02-predeclared-types-and-declarations.html',
            title: 'Ch.2 预声明类型与变量声明',
          },
          {
            file: 'ch03-composite-types.html',
            title: 'Ch.3 复合类型：数组、切片、字符串、Map 与结构体',
          },
          {
            file: 'ch04-blocks-shadows-and-control-structures.html',
            title: 'Ch.4 代码块、同名变量与控制结构',
          },
          {
            file: 'ch05-functions.html',
            title: 'Ch.5 函数：多返回值、闭包、defer 与值传递',
          },
          {
            file: 'ch06-pointers.html',
            title: 'Ch.6 指针：内存语义、可变性与垃圾回收',
          },
          {
            file: 'ch07-types-methods-and-interfaces.html',
            title: 'Ch.7 类型、方法与接口：组合、隐式实现与依赖注入',
          },
          {
            file: 'ch08-generics.html',
            title: 'Ch.8 泛型：类型参数、约束机制与工程取舍',
          },
          {
            file: 'ch09-errors.html',
            title: 'Ch.9 错误处理：创建、传递、检查与 panic / recover',
          },
          {
            file: 'ch10-modules-packages-and-imports.html',
            title: 'Ch.10 模块、包与导入',
          },
          {
            file: 'ch11-go-tooling.html',
            title: 'Ch.11 Go 工具链',
          },
          {
            file: 'ch12-concurrency-in-go.html',
            title: 'Ch.12 Go 并发编程',
          },
        ],
      },
    ],
  };

  window.NOTE_COLLECTIONS = window.NOTE_COLLECTIONS || {};
  window.NOTE_COLLECTIONS[nav.id] = nav;
  window.NOTE_NAV = nav;
})();
