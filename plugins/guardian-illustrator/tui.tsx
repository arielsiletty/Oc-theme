import { Plugin, usePlugin } from "@opencode/plugin/tui"

const ACCENT_DARK = "#D77757"
const ACCENT_LIGHT = "#C15F3C"
const MUTED_DARK = "#A8A8A8"
const MUTED_LIGHT = "#5C5C5C"
const RULE_DARK = "#888888"
const RULE_LIGHT = "#9A9A9A"
const STATUS_DARK = "#FF6B80"
const STATUS_LIGHT = "#C93B4B"

const LOGO_ROWS = [
  " ▛▀▀▀▀▀▜ ",
  " ▌     ▐ ",
  " ▙▄▄▄▄▄▟ ",
]

function shortenPath(path: string) {
  const home = path.match(/^\/home\/[^/]+/)
  if (home && path.startsWith(home[0])) return "~" + path.slice(home[0].length)
  const root = path.match(/^\/root(?=\/|$)/)
  if (root) return "~" + path.slice(root[0].length)
  return path
}

function usePalette() {
  const context = usePlugin()
  const dark = () => context.themeMode !== "light"
  return {
    accent: () => (dark() ? ACCENT_DARK : ACCENT_LIGHT),
    muted: () => (dark() ? MUTED_DARK : MUTED_LIGHT),
    base: () => (dark() ? "#FFFFFF" : "#1F1F1F"),
    status: () => (dark() ? STATUS_DARK : STATUS_LIGHT),
  }
}

function useModelInfo() {
  const context = usePlugin()
  const current = () => context.ui.model.current()
  return {
    name: () => {
      const selected = current()
      if (!selected) return "OpenCode"
      const models = context.data.location.model.list(context.location) ?? []
      const model = models.find(
        (entry) =>
          entry.providerID === selected.providerID && entry.modelID === selected.modelID,
      )
      return model?.name ?? selected.modelID
    },
    variant: () => current()?.variant,
  }
}

function ClaudeHeader() {
  const context = usePlugin()
  const palette = usePalette()
  const model = useModelInfo()

  const cwd = () => {
    const directory = context.location?.directory ?? context.data.location.default().directory
    return shortenPath(directory)
  }

  const modelLine = () => {
    const variant = model.variant()
    return variant ? `${model.name()} · ${variant}` : model.name()
  }

  return (
    <box
      id="claude-header"
      position="absolute"
      top={0}
      left={0}
      width="100%"
      zIndex={200}
      flexDirection="column"
      alignItems="flex-start"
      flexShrink={0}
    >
      <box flexDirection="row" height={1} alignItems="center">
        <text fg={palette.accent()}>{LOGO_ROWS[0] + "  "}</text>
        <text fg={palette.base()}>
          <b>OpenCode</b>
        </text>
        <text fg={palette.muted()}>{` v${context.app.version}`}</text>
      </box>
      <box flexDirection="row" height={1} alignItems="center">
        <text fg={palette.accent()}>{LOGO_ROWS[1] + "  "}</text>
        <text fg={palette.muted()}>{modelLine()}</text>
      </box>
      <box flexDirection="row" height={1} alignItems="center">
        <text fg={palette.accent()}>{LOGO_ROWS[2] + "  "}</text>
        <text fg={palette.muted()}>{cwd()}</text>
      </box>
    </box>
  )
}

function PromptFooter(input: { mode?: "normal" | "shell" }) {
  const palette = usePalette()
  const model = useModelInfo()

  const mode = () => (input.mode === "shell" ? "Shell" : "Build")
  const variant = () => model.variant() ?? "default"

  return (
    <box width="100%" flexDirection="column" alignItems="stretch" flexShrink={0}>
      <box
        width="100%"
        flexDirection="row"
        justifyContent="space-between"
        paddingLeft={2}
        paddingRight={2}
        height={1}
      >
        <text fg={palette.status()}>{`⏵⏵ ${mode()} · shift+tab agents`}</text>
        <text fg={palette.muted()}>ctrl+p commands</text>
      </box>
      <box
        width="100%"
        flexDirection="row"
        justifyContent="flex-end"
        paddingLeft={2}
        paddingRight={2}
        height={1}
      >
        <text fg={palette.muted()}>{`◐ ${variant()} · /model`}</text>
      </box>
    </box>
  )
}

const RULE_CHARS = {
  topLeft: "─",
  topRight: "─",
  bottomLeft: "─",
  bottomRight: "─",
  horizontal: "─",
  vertical: "│",
  cross: "┼",
  topT: "─",
  bottomT: "─",
  leftT: "─",
  rightT: "─",
}

const PROMPT_CHARS = {
  topLeft: "",
  topRight: "",
  bottomLeft: "",
  bottomRight: "",
  horizontal: " ",
  vertical: "❯",
  cross: "",
  topT: "",
  bottomT: "",
  leftT: "",
  rightT: "",
}

const BORDER_TOP = ["top"]
const BORDER_LEFT = ["left"]
const BORDER_BOTTOM = ["bottom"]
const NO_BORDER: string[] = []

function walk(node: any, visit: (node: any) => boolean | void) {
  if (!node) return false
  const result = visit(node)
  if (result === false) return false
  const children = node.getChildren?.()
  if (children) {
    for (const child of children) {
      if (walk(child, visit) === false) return false
    }
  }
  return true
}

function findNode(node: any, predicate: (node: any) => boolean) {
  let found: any
  walk(node, (current) => {
    if (predicate(current)) {
      found = current
      return false
    }
  })
  return found
}

function sameColor(current: any, hex: string) {
  if (!current || typeof current.toInts !== "function") return false
  const value = hex.replace("#", "")
  if (value.length !== 6) return false
  const r = parseInt(value.slice(0, 2), 16)
  const g = parseInt(value.slice(2, 4), 16)
  const b = parseInt(value.slice(4, 6), 16)
  const ints = current.toInts()
  return ints[0] === r && ints[1] === g && ints[2] === b
}

function sameValue(current: any, value: any) {
  if (current === value) return true
  if (typeof value === "string" && value.startsWith("#") && sameColor(current, value)) return true
  if (value && typeof value === "object" && current && typeof current === "object") {
    try {
      return JSON.stringify(current) === JSON.stringify(value)
    } catch {
      return false
    }
  }
  return false
}

function assign(node: any, props: Record<string, any>) {
  if (!node) return
  for (const key of Object.keys(props)) {
    const value = props[key]
    try {
      if (sameValue(node[key], value)) continue
      node[key] = value
    } catch {
      // Internal host renderables may reject individual properties.
    }
  }
}

function containsBorder(node: any, side: string) {
  return !!findNode(node, (current) => {
    const border = current.border
    if (Array.isArray(border)) return border.includes(side)
    return border === true
  })
}

function findTabBar(outer: any, exclude: any) {
  for (const child of outer.getChildren?.() ?? []) {
    if (child === exclude) continue
    const tabPulse = findNode(child, (node) => {
      const id = String(node.id ?? "")
      return id.startsWith("tab_pulse") || id.startsWith("title_shimmer")
    })
    if (tabPulse) return child
  }
}

function findTextarea(root: any) {
  return findNode(root, (node) => {
    const id = String(node.id ?? "")
    if (!id.startsWith("textarea")) return false
    return node.visible !== false && (node.height > 0 || node.width > 0)
  })
}

function styleComposer(context: any, textarea: any, options: { wrapperPaddingTop?: number } = {}) {
  const inner = textarea.parent
  const promptFrame = inner?.parent
  const promptRoot = promptFrame?.parent
  const wrapper = promptRoot?.parent
  if (!inner || !promptFrame || !promptRoot || !wrapper) return undefined

  const dark = context.themeMode !== "light"
  const base = dark ? "#FFFFFF" : "#1F1F1F"
  const bg = dark ? "#000000" : "#FBFBF8"
  const rule = dark ? RULE_DARK : RULE_LIGHT

  assign(wrapper, {
    width: "100%",
    maxWidth: "100%",
    paddingLeft: 0,
    paddingRight: 0,
    flexShrink: 0,
  })
  if (options.wrapperPaddingTop !== undefined) {
    assign(wrapper, { paddingTop: options.wrapperPaddingTop })
  }

  // Full-width top rule and Claude's white prompt chevron.
  assign(promptRoot, {
    width: "100%",
    border: BORDER_TOP,
    borderColor: rule,
    customBorderChars: RULE_CHARS,
    backgroundColor: "transparent",
  })
  assign(promptFrame, {
    width: "100%",
    border: BORDER_LEFT,
    borderColor: base,
    customBorderChars: PROMPT_CHARS,
    backgroundColor: "transparent",
  })

  assign(inner, {
    backgroundColor: bg,
    paddingTop: 0,
    paddingBottom: 0,
    paddingLeft: 1,
    paddingRight: 1,
    flexShrink: 0,
  })
  for (const child of inner.getChildren?.() ?? []) {
    if (child === textarea) continue
    const id = String(child.id ?? "")
    if (id.startsWith("slot-")) continue
    assign(child, { visible: false })
  }
  assign(textarea, {
    placeholder: "",
    backgroundColor: "transparent",
  })

  const rootChildren = promptRoot.getChildren?.() ?? []
  const bottomOuter =
    rootChildren.find((child: any) => child !== promptFrame && containsBorder(child, "bottom")) ??
    rootChildren.find(
      (child: any) => child !== promptFrame && child !== rootChildren[rootChildren.length - 1],
    )
  if (bottomOuter) {
    assign(bottomOuter, {
      width: "100%",
      border: NO_BORDER,
      paddingLeft: 0,
      paddingRight: 0,
      flexShrink: 0,
    })
    const bottomRule = findNode(bottomOuter, (node) => {
      const border = node.border
      return Array.isArray(border) && border.includes("bottom")
    })
    assign(bottomRule, {
      width: "100%",
      border: BORDER_BOTTOM,
      borderColor: rule,
      customBorderChars: RULE_CHARS,
    })
  }

  const footer = rootChildren.find((child: any) => child !== promptFrame && child !== bottomOuter)
  assign(footer, {
    width: "100%",
    flexDirection: "column",
    alignItems: "stretch",
    flexShrink: 0,
    backgroundColor: "transparent",
  })

  return { inner, promptFrame, promptRoot, wrapper, footer, rootChildren }
}

function styleHeader(root: any) {
  const header = findNode(root, (node) => node.id === "claude-header")
  if (!header) return
  assign(header, {
    position: "absolute",
    top: 0,
    left: 0,
    width: "100%",
    zIndex: 200,
    flexDirection: "column",
    alignItems: "flex-start",
    flexShrink: 0,
    paddingLeft: 0,
    paddingRight: 0,
    paddingTop: 0,
    paddingBottom: 0,
  })
}

function styleHome(context: any) {
  const root = context.renderer.root
  const textarea = findTextarea(root)
  if (!textarea) return
  const styled = styleComposer(context, textarea, { wrapperPaddingTop: 1 })
  if (!styled) return
  const { wrapper } = styled
  const content = wrapper.parent
  const outer = content?.parent
  if (!content || !outer) return

  // Hide the tab strip; Claude Code keeps the top edge for the header only.
  const tabBar = findTabBar(outer, content)
  if (tabBar) assign(tabBar, { visible: false })

  // Home content: remove centered masthead/update notice, pin composer near the top.
  for (const child of content.getChildren?.() ?? []) {
    if (child !== wrapper) assign(child, { visible: false })
  }
  assign(content, {
    alignItems: "stretch",
    justifyContent: "flex-start",
    paddingTop: 4,
    paddingBottom: 0,
    paddingLeft: 0,
    paddingRight: 0,
  })

  // Hide the built-in footer wrapper; the global header is rendered from the app slot.
  const outerChildren = outer.getChildren?.() ?? []
  const boxes = outerChildren.filter(
    (child: any) => child !== content && child !== tabBar && String(child.id ?? "").startsWith("box"),
  )
  const footerWrapper = boxes[boxes.length - 1]
  if (footerWrapper) assign(footerWrapper, { visible: false })

  styleHeader(root)
}

function hidePopups(root: any) {
  walk(root, (node) => {
    // OpenCode's top-right toast notification.
    const border = node.border
    const sideBorders =
      Array.isArray(border) && border.includes("left") && border.includes("right")
    if (
      Number(node.zIndex) === 2600 &&
      Number(node.top) === 1 &&
      Number(node.right) === 2 &&
      sideBorders
    ) {
      assign(node, { visible: false })
    }
    // Slash/@ autocomplete popup that floats above the composer and covers the header.
    if (Number(node.zIndex) === 100 && node.top !== undefined) {
      const scroll = findNode(node, (child) => String(child.id ?? "").startsWith("scrollbox"))
      if (scroll) assign(node, { visible: false })
    }
  })
}

function styleSession(context: any) {
  const root = context.renderer.root
  const textarea = findTextarea(root)
  if (!textarea) return
  const styled = styleComposer(context, textarea)
  if (!styled) return
  const { wrapper } = styled
  const content = wrapper.parent
  const outer = content?.parent
  if (!content || !outer) return

  const tabBar = findTabBar(outer, content)
  if (tabBar) assign(tabBar, { visible: false })

  // Session content container has a 2-column gutter and a bottom pad in the default TUI.
  assign(content, {
    paddingLeft: 0,
    paddingRight: 0,
  })

  // Keep the header area clear: header occupies rows 0-2, two blank rows, then chat starts.
  for (const child of content.getChildren?.() ?? []) {
    if (child === wrapper) continue
    const scroll = findNode(child, (node) => String(node.id ?? "").startsWith("scrollbox"))
    if (!scroll) continue
    assign(child, { paddingTop: 4 })
  }

  styleHeader(root)
}

export default Plugin.define({
  id: "guardian-illustrator",
  setup(context) {
    context.ui.slot({
      append: "app",
      render: () => <ClaudeHeader />,
    })

    context.ui.slot({
      replace: "home.footer",
      render: () => <box height={0} />,
    })

    context.ui.slot({
      replace: "prompt.footer",
      render: (input) => <PromptFooter mode={input.mode} />,
    })

    const apply = () => {
      try {
        hidePopups(context.renderer.root)
        const route = context.ui.router.current().type
        if (route === "home") styleHome(context)
        else if (route === "session") styleSession(context)
      } catch {
        // Host tree shape is internal; fail quietly if it changes.
      }
      try {
        context.renderer.root?.requestRender?.()
      } catch {
        // Ignore renderer lifecycle races.
      }
    }

    const first = setTimeout(apply, 300)
    const timer = setInterval(apply, 150)

    return () => {
      clearTimeout(first)
      clearInterval(timer)
    }
  },
})
