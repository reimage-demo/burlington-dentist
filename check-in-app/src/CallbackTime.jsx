import React from "react";
import * as Select from "@radix-ui/react-select";
import {Check, ChevronDown} from "lucide-react";
import {windows} from "../../shared/brief";

export function CallbackTime({value, onChange, disabled}) {
  return <div className="callback-time">
    <label htmlFor="callback-time">Best time to call</label>
    <Select.Root name="callback" value={value} onValueChange={onChange} disabled={disabled}>
      <Select.Trigger id="callback-time" className="callback-trigger">
        <Select.Value/>
        <Select.Icon asChild><ChevronDown size={18} aria-hidden="true"/></Select.Icon>
      </Select.Trigger>
      <Select.Portal>
        <Select.Content className="callback-options" position="popper" sideOffset={5} collisionPadding={12}>
          <Select.Viewport>{windows.map(option =>
            <Select.Item key={option} value={option} className="callback-option">
              <Select.ItemText>{option}</Select.ItemText>
              <Select.ItemIndicator><Check size={17} aria-hidden="true"/></Select.ItemIndicator>
            </Select.Item>
          )}</Select.Viewport>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  </div>;
}
