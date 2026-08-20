import * as React from "react";

import { Check, MessageSquareText, Palette } from "lucide-react";
import { useTranslation } from "react-i18next";

import {
  type ColorTheme,
  useTheme,
} from "~/components/theme-provider";
import { Button } from "~/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu";
import { Switch } from "~/components/ui/switch";
import { setBubbleMode, useBubbleMode } from "~/lib/bubble-mode";

const COLOR_THEME_OPTIONS: Array<{ value: ColorTheme; labelKey: string }> = [
  { value: "default", labelKey: "color_default" },
  { value: "claude", labelKey: "color_claude" },
  { value: "t3-chat", labelKey: "color_t3_chat" },
  { value: "mono", labelKey: "color_mono" },
  { value: "bubblegum", labelKey: "color_bubblegum" },
  { value: "modu-xiaozhu", labelKey: "color_modu_xiaozhu" },
  { value: "custom", labelKey: "color_custom" },
];

/**
 * 墨渡小筑的轻量设置入口。
 * 暂时挂在应用右下角，避免为了几个设置项重写体积很大的 sidebar；
 * 后续活动中心落地后可把同一组件移进侧栏或 Workbench。
 */
export function ModuQuickSettings() {
  const { t } = useTranslation();
  const { colorTheme, setColorTheme } = useTheme();
  const bubbleMode = useBubbleMode();

  return (
    <div className="fixed right-3 bottom-3 z-40 flex items-center gap-2 rounded-full border bg-background/90 p-1.5 shadow-lg backdrop-blur supports-backdrop-filter:bg-background/70">
      <div
        className="flex items-center gap-2 rounded-full px-2"
        title={t("conversation_sidebar.bubble_mode_description")}
      >
        <MessageSquareText className="size-4 text-muted-foreground" />
        <span className="hidden text-xs text-foreground sm:inline">
          {t("conversation_sidebar.bubble_mode")}
        </span>
        <Switch
          size="sm"
          checked={bubbleMode === "split"}
          aria-label={t("conversation_sidebar.bubble_mode_label", {
            label: t(
              bubbleMode === "split"
                ? "conversation_sidebar.bubble_mode_split"
                : "conversation_sidebar.bubble_mode_normal",
            ),
          })}
          onCheckedChange={(checked) => {
            setBubbleMode(checked ? "split" : "normal");
          }}
        />
      </div>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="rounded-full"
            aria-label={t("conversation_sidebar.theme_color")}
            title={t("conversation_sidebar.theme_color")}
          >
            <Palette className="size-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-44" side="top" align="end">
          <DropdownMenuLabel>{t("conversation_sidebar.theme_color")}</DropdownMenuLabel>
          <DropdownMenuSeparator />
          {COLOR_THEME_OPTIONS.map((option) => {
            const selected = option.value === colorTheme;
            return (
              <DropdownMenuItem
                key={option.value}
                onClick={() => {
                  setColorTheme(option.value);
                }}
              >
                <span className="flex-1">
                  {t(`conversation_sidebar.${option.labelKey}`)}
                </span>
                <Check className={selected ? "size-4" : "size-4 opacity-0"} />
              </DropdownMenuItem>
            );
          })}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
