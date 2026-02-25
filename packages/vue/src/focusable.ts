import type { NodeDef } from '@spatial-navigation/runtime'
import type { PropType } from 'vue'
import type { UseFocusableOptions } from './composables'

import { computed, defineComponent, h } from 'vue'
import { useFocusable } from './composables'

type FocusableTag = keyof HTMLElementTagNameMap

export interface FocusableProps extends UseFocusableOptions {
  as?: FocusableTag
}

export const Focusable = defineComponent({
  name: 'Focusable',
  inheritAttrs: false,
  props: {
    as: {
      type: String as PropType<FocusableTag>,
      default: 'div',
    },
    id: {
      type: String,
      required: true,
    },
    scopeId: String,
    disabled: Boolean,
    group: String,
    tabLevel: String as PropType<NodeDef['tabLevel']>,
    index: Object as PropType<NodeDef['index']>,
    neighbors: Object as PropType<NodeDef['neighbors']>,
    onConfirm: Function as PropType<NodeDef['onConfirm']>,
    onBack: Function as PropType<NodeDef['onBack']>,
    onMenu: Function as PropType<NodeDef['onMenu']>,
  },
  setup(props, { attrs, slots }) {
    const options = computed<UseFocusableOptions>(() => ({
      id: props.id,
      scopeId: props.scopeId,
      disabled: props.disabled,
      group: props.group,
      tabLevel: props.tabLevel,
      index: props.index,
      neighbors: props.neighbors,
      onConfirm: props.onConfirm,
      onBack: props.onBack,
      onMenu: props.onMenu,
    }))
    const { setElement, focusableAttrs } = useFocusable(options)

    return () => h(
      props.as,
      {
        ...attrs,
        'ref': setElement,
        'tabindex': focusableAttrs.value.tabindex,
        'data-focused': focusableAttrs.value['data-focused'],
        'aria-disabled': props.disabled ? 'true' : undefined,
      },
      slots.default ? slots.default() : undefined,
    )
  },
})
