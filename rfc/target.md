你要交付的不是“一个能用手柄点网页的库”，而是一套 输入 → 导航/焦点 → 渲染状态 的可移植运行时（runtime），外加 Vue/React 的薄适配层（adapter）。目标是：业务方只要用你的组件/指令包起来，就自动拥有主机式交互。

下面给你一套可工程落地的架构（偏实用、可扩展、可嵌入）。

⸻

1) 核心分层：Runtime 纯逻辑 + Adapter 纯框架胶水

A. @console-ui/runtime（框架无关）

只做四件事：
	1.	Input：Gamepad/Keyboard/Remote → 语义动作（NAV_* / CONFIRM / BACK / …）
	2.	FocusGraph：可聚焦节点注册表 + scope（弹窗/侧栏/页面）+ 历史栈
	3.	Navigator：根据 action 决定 next focus（索引导航优先，空间导航兜底）
	4.	Effects：focus 变化产生副作用（滚动、震动/音效 hooks、日志、telemetry）

这层不依赖 DOM 也行，但为了网页落地，建议允许节点提供 measure()（返回 rect）和 focus()。

B. @console-ui/react & @console-ui/vue

薄封装：
	•	提供 Focusable / FocusScope / Rail / Grid / Dialog 等组件（或指令）
	•	自动注册节点、绑定 ref、更新 disabled、收集 rect、应用 aria/tabindex
	•	把引擎状态通过 hooks / composables 注入给 UI（比如 isFocused）

这层尽量不写导航逻辑，只做“把框架世界翻译成 runtime 世界”。

⸻

2) 最小可用 API：业务接入要像“搭积木”

你交付给业务方的核心原语（建议）
	•	ConsoleUIProvider：挂载引擎、输入源、全局配置
	•	FocusScope：限定焦点活动范围（弹窗/侧边栏）
	•	Focusable：任何可聚焦元素（卡片/按钮/列表项）
	•	Rail：一维列表（横/竖）
	•	Grid：二维网格
	•	FocusPortal（可选）：跨层渲染/Teleport 时保持注册正确

业务方用法要像这样简单（概念示例）：
	•	首页：<Grid> 里一堆 <Focusable>
	•	弹窗：<FocusScope trap restoreFocus> 包起来
	•	路由切换：<Provider restoreKey={routeKey}>

⸻

3) 导航策略：先结构化导航，再几何兜底（手感更像主机）

你引擎里最好同时支持三种导航策略，并能混用：
	1.	IndexNav（索引导航）：Grid/Rail 的行列索引移动
	•	优点：快、稳定、不会“跳到奇怪的地方”
	2.	ExplicitNeighbors（显式邻居）：业务可指定 neighbors={{right:'id2'}}
	•	优点：复杂布局可控（比如异形卡片）
	3.	SpatialNav（空间导航兜底）：rect 计算选最合理候选
	•	优点：不需要业务标注也能跑起来

引擎决策顺序建议：
显式邻居 > 索引 > 空间（可配置）

⸻

4) FocusGraph 数据模型（关键点：scope + history + node）

Node（节点）
	•	id: string
	•	scopeId: string
	•	group?: string（rail/grid 名称）
	•	disabled?: boolean
	•	kind?: 'button'|'card'|'input'...
	•	measure(): Rect（可缓存）
	•	focus(): void（落到 DOM）
	•	onConfirm?(): void
	•	onBack?(): void
	•	neighbors?: Partial<Record<Dir, string>>

Scope（作用域）
	•	id
	•	parentId?
	•	trap: boolean（焦点陷阱）
	•	defaultFocusId?
	•	restoreFocus: boolean

History
	•	stack: {scopeId, focusId, scrollSnapshot?}[]
用于 BACK、关闭弹窗、路由返回的“主机式恢复”。

⸻

5) 输入引擎（Input）：你要做“手感”，不是“能触发”

建议把“按下/长按/连发”做成通用策略，不要散落在业务里：
	•	摇杆 deadzone（0.2 左右）
	•	首次触发立即，后续连发：delay 250ms，interval 80ms（可配置）
	•	输入模式切换：检测到手柄→gamepadMode；鼠标移动→pointerMode（对 hover/焦点样式很重要）
	•	断连/重连：gamepadconnected / gamepaddisconnected + 轮询兜底

输出统一为：dispatch(Action)（语义动作）

⸻

6) 渲染/样式：焦点态是第一公民

你需要给业务方一个简单且一致的“焦点态”机制：
	•	Focusable 暴露 data-focused="true|false"
	•	或提供 isFocused render props / slot props
	•	默认焦点样式主题化（outline/scale/shadow/transition）
	•	gamepadMode 下弱化 hover（避免“两个高亮”打架）

⸻

7) 与 Vue/React 的集成方式（建议两套：组件式 + 低侵入指令式）

React
	•	Provider + hooks：useConsoleUI(), useFocusable(id, opts)
	•	Focusable 组件内部用 useLayoutEffect 注册/更新节点
	•	rect 缓存：ResizeObserver + MutationObserver（必要时）触发“布局脏标记”

Vue
	•	app.use(ConsoleUIPlugin, config)
	•	v-focusable="{ id, onConfirm, disabled }" 指令（低侵入）
	•	<Focusable> 组件（推荐，语义更清晰）
	•	provide/inject 引擎实例，onMounted/onBeforeUnmount 注册生命周期

两边适配层要尽量共享：把“DOM 测量、滚动容器查找、focus 落点”这些抽到 @console-ui/dom 包里复用。

⸻

8) 性能与大列表：引擎必须“懒”和“缓存”

主机 UI 常见大列表/卡片墙，最怕你每次导航都全量算 rect。

建议：
	•	rect 缓存：节点只在“可见”或“布局变更”时更新
	•	候选集合：按 scope/group 维护索引；空间导航只在同组/同容器内找候选
	•	虚拟列表：支持 virtual 模式（只注册可见项），并允许“按索引跳转”的导航（避免空间候选缺失）

⸻

9) 给你一个“最小落地里程碑”（不绕弯）
	1.	runtime：FocusGraph + 索引导航（Rail/Grid）+ confirm/back
	2.	React adapter：Provider + Focusable + FocusScope
	3.	加 scroll effect：焦点永远可见
	4.	加 Gamepad 输入 + 连发节流
	5.	加空间导航兜底 + rect 缓存
	6.	加路由/弹窗的 restore（历史栈）
	7.	Vue adapter（复用 dom 包）

做到第 4 步，你就已经能做一个很像主机的首页了；第 6 步才是真正“像系统 UI”。

⸻

10) 一个命名建议（你会需要清晰的包结构）
	•	@console-ui/runtime
	•	@console-ui/dom
	•	@console-ui/react
	•	@console-ui/vue
	•	@console-ui/primitives（Grid/Rail/Dialog 等高阶原语，可选）

⸻

这套设计的关键是：业务不写导航逻辑，只声明结构（Grid/Rail/Scope）和少量语义（confirm/back/disabled），剩下交给引擎。你做得越“结构化”，手感越像主机，Bug 越少。
