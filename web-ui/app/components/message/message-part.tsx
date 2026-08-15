import * as React from "react";
import { useTranslation } from "react-i18next";

import type { ReasoningPart, ToolPart, UIMessagePart } from "~/types";

import { useBubbleMode } from "~/lib/bubble-mode";
import { ChainOfThought } from "./chain-of-thought";
import { AudioPart } from "./parts/audio-part";
import { DocumentPart } from "./parts/document-part";
import { ImagePart } from "./parts/image-part";
import { ReasoningPart as ReasoningFallbackPart } from "./parts/reasoning-part";
import { ReasoningStepPart } from "./parts/reasoning-step-part";
import { TextPart } from "./parts/text-part";
import { ToolPart as ToolStepPart } from "./parts/tool-part";
import { VideoPart } from "./parts/video-part";

type ThinkingStep =
  | {
      type: "reasoning";
      reasoning: ReasoningPart;
    }
  | {
      type: "tool";
      tool: ToolPart;
    };

type MessagePartBlock =
  | {
      type: "thinking";
      steps: ThinkingStep[];
    }
  | {
      type: "content";
      part: UIMessagePart;
      index: number;
    };

export function groupMessageParts(parts: UIMessagePart[]): MessagePartBlock[] {
  const result: MessagePartBlock[] = [];
  let currentThinkingSteps: ThinkingStep[] = [];

  const flushThinkingSteps = () => {
    if (currentThinkingSteps.length === 0) return;
    result.push({ type: "thinking", steps: currentThinkingSteps });
    currentThinkingSteps = [];
  };

  parts.forEach((part, index) => {
    if (part.type === "reasoning") {
      currentThinkingSteps.push({ type: "reasoning", reasoning: part });
      return;
    }

    if (part.type === "tool") {
      currentThinkingSteps.push({ type: "tool", tool: part });
      return;
    }

    flushThinkingSteps();
    result.push({ type: "content", part, index });
  });

  flushThinkingSteps();
  return result;
}

// 🏠 墨渡小筑：单气泡字数上限
const MAX_BUBBLE_CHARS = 80;
// 🏠 墨渡小筑：整条消息超过此长度则不拆（防刷屏）
const MAX_SPLIT_TOTAL_CHARS = 600;
// 🏠 墨渡小筑：连续符号/emoji 串每 24 个一组
const SYMBOL_GROUP_SIZE = 24;

/**
 * 🏠 墨渡小筑定制：长消息拆短句
 * 把长文本按句末标点拆成多个短句片段，一段一个小气泡。
 * - 太短的文本不拆（避免碎片化）
 * - 含 markdown 块级语法（标题/列表/引用/代码块）时不拆（避免破坏格式）
 * - 超过总字数上限不拆（防刷屏）
 * - 连续符号/emoji 串（如 👉👉👉）按组切分
 */
function splitLongText(text: string): string[] {
  const trimmed = text.trim();
  if (trimmed.length <= 60) return [text];
  if (trimmed.length > MAX_SPLIT_TOTAL_CHARS) return [text];

  // 纯符号/emoji 长串（无中英文数字空白）：每 SYMBOL_GROUP_SIZE 个一组
  if (/^[^\u4e00-\u9fa5a-zA-Z0-9\s]{25,}$/.test(trimmed)) {
    const groups: string[] = [];
    for (let i = 0; i < trimmed.length; i += SYMBOL_GROUP_SIZE) {
      groups.push(trimmed.slice(i, i + SYMBOL_GROUP_SIZE));
    }
    return groups.length > 1 ? groups : [text];
  }

  // markdown 块级标记检测：拆了会破坏格式，直接不拆
  if (/(^|\n)\s*(#{1,6}\s|[-*+]\s|\d+\.\s|>\s|```)/.test(trimmed)) {
    return [text];
  }

  const segments: string[] = [];
  let current = "";

  // 按中英文句末标点切分（保留标点）
  const pieces = trimmed.split(/(?<=[。！？!?；;])/);
  for (const piece of pieces) {
    current += piece;
    if (current.length >= 12 && /[。！？!?；;]$/.test(current)) {
      segments.push(current);
      current = "";
    }
  }
  if (current.trim()) segments.push(current);

  // 合并过短的碎片，避免一两个字飘一个气泡；单气泡超 MAX_BUBBLE_CHARS 的整句不硬切
  const merged: string[] = [];
  for (const seg of segments) {
    if (merged.length > 0 && (seg.length < 8 || merged[merged.length - 1].length + seg.length <= 30)) {
      merged[merged.length - 1] += seg;
    } else {
      merged.push(seg);
    }
  }

  return merged.length > 1 ? merged : [text];
}

interface MessagePartsProps {
  parts: UIMessagePart[];
  loading?: boolean;
  onToolApproval?: (toolCallId: string, approved: boolean, reason: string, answer?: string) => void | Promise<void>;
  onClickCitation?: (id: string) => void;
}

function renderContentPart(
  part: UIMessagePart,
  t: (key: string, options?: Record<string, unknown>) => string,
  loading?: boolean,
  onClickCitation?: (id: string) => void,
  splitMode = false,
) {
  switch (part.type) {
    case "text": {
      // 流式渲染中不拆，等消息稳定后再分段
      if (loading) {
        return <TextPart text={part.text} isAnimating={loading} onClickCitation={onClickCitation} />;
      }
      // 🏠 墨渡小筑：仅分段模式下拆句
      const segments = splitMode ? splitLongText(part.text) : [part.text];
      if (segments.length <= 1) {
        return <TextPart text={part.text} onClickCitation={onClickCitation} />;
      }
      // 🏠 墨渡小筑：一个短句一个气泡
      return (
        <div className="flex flex-col gap-1.5">
          {segments.map((segment, segmentIndex) => (
            <div
              key={`${segmentIndex}-${segment.length}`}
              data-message-bubble
              className="max-w-[85%] rounded-lg bg-muted px-4 py-2"
            >
              <TextPart text={segment} onClickCitation={onClickCitation} />
            </div>
          ))}
        </div>
      );
    }
    case "image":
      return <ImagePart url={part.url} />;
    case "video":
      return <VideoPart url={part.url} />;
    case "audio":
      return <AudioPart url={part.url} />;
    case "document":
      return <DocumentPart url={part.url} fileName={part.fileName} mime={part.mime} />;
    case "reasoning":
      return (
        <ReasoningFallbackPart reasoning={part.reasoning} isFinished={part.finishedAt != null} />
      );
    case "tool":
      return (
        <div className="text-xs text-muted-foreground">{t("message_parts.tool_step_hint")}</div>
      );
  }
}

export const MessageParts = React.memo(({
  parts,
  loading = false,
  onToolApproval,
  onClickCitation,
}: MessagePartsProps) => {
  const { t } = useTranslation("message");
  // 🏠 墨渡小筑：读取气泡模式（normal/split）
  const bubbleMode = useBubbleMode();
  const groupedParts = React.useMemo(() => groupMessageParts(parts), [parts]);

  return (
    <>
      {groupedParts.map((block, blockIndex) => {
        if (block.type === "thinking") {
          if (block.steps.length === 0) return null;

          const isReasoningOnlyBlock = block.steps.every((step) => step.type === "reasoning");
          const hasLoadingReasoning = block.steps.some(
            (step) => step.type === "reasoning" && step.reasoning.finishedAt == null,
          );
          const enableAdaptiveWidth = isReasoningOnlyBlock && !hasLoadingReasoning;

          return (
            <ChainOfThought
              key={`thinking-${blockIndex}`}
              className="my-1"
              collapsedAdaptiveWidth={enableAdaptiveWidth}
              collapseLabel={t("message_parts.collapse_thinking")}
              showMoreLabel={(hiddenCount) =>
                t("message_parts.expand_thinking_steps", { count: hiddenCount })
              }
              steps={block.steps}
              renderStep={(step, stepIndex, { isFirst, isLast }) => {
                if (step.type === "reasoning") {
                  const stepKey = step.reasoning.createdAt ?? `${blockIndex}-${stepIndex}`;
                  return (
                    <ReasoningStepPart
                      key={stepKey}
                      reasoning={step.reasoning}
                      collapsedAdaptiveWidth={enableAdaptiveWidth}
                      isFirst={isFirst}
                      isLast={isLast}
                    />
                  );
                }

                const stepKey = step.tool.toolCallId || `${blockIndex}-${stepIndex}`;
                return (
                  <ToolStepPart
                    key={stepKey}
                    tool={step.tool}
                    loading={loading && step.tool.output.length === 0}
                    onToolApproval={onToolApproval}
                    isFirst={isFirst}
                    isLast={isLast}
                  />
                );
              }}
            />
          );
        }

        return (
          <React.Fragment key={`content-${block.index}`}>
            {renderContentPart(block.part, t, loading, onClickCitation, bubbleMode === "split")}
          </React.Fragment>
        );
      })}
    </>
  );
});

interface MessagePartProps {
  part: UIMessagePart;
  loading?: boolean;
  onToolApproval?: (toolCallId: string, approved: boolean, reason: string, answer?: string) => void | Promise<void>;
  onClickCitation?: (id: string) => void;
}

export function MessagePart({ part, loading, onToolApproval, onClickCitation }: MessagePartProps) {
  return (
    <MessageParts
      parts={[part]}
      loading={loading}
      onToolApproval={onToolApproval}
      onClickCitation={onClickCitation}
    />
  );
}
