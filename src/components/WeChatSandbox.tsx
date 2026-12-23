import { useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import type { ChatMessage, ChatScenario, StickerItem } from '../types/sticker';
import { StickerCanvas } from './StickerCanvas';

interface WeChatSandboxProps {
  scenarios: ChatScenario[];
  activeScenarioId: string;
  onSelectScenario: (id: string) => void;
  messages: ChatMessage[];
  stickers: StickerItem[];
  onSendSticker: (sticker: StickerItem) => void;
  onSendOtherText: (text: string) => void;
  onResetChat: () => void;
}

export function WeChatSandbox({
  scenarios,
  activeScenarioId,
  onSelectScenario,
  messages,
  stickers,
  onSendSticker,
  onSendOtherText,
  onResetChat,
}: WeChatSandboxProps) {
  const [customLine, setCustomLine] = useState('');
  const listRef = useRef<HTMLDivElement | null>(null);
  const scenario = scenarios.find((s) => s.id === activeScenarioId) || scenarios[0];

  useEffect(() => {
    const el = listRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages.length]);

  const submitCustom = () => {
    const text = customLine.trim();
    if (!text) return;
    onSendOtherText(text);
    setCustomLine('');
  };

  return (
    <aside className="wechat-phone" aria-label="微信聊天实战试发">
      <div className="wechat-topbar">
        <div className="wechat-contact">
          <strong>{scenario.contactName}</strong>
          <span>{scenario.contactRole} · 试发预览</span>
        </div>
        <button
          type="button"
          className="icon-btn"
          title="清空重置对话"
          aria-label="清空重置对话"
          onClick={onResetChat}
        >
          <RotateCcw size={16} />
        </button>
      </div>

      <div className="wechat-scenarios" role="tablist" aria-label="聊天剧本">
        {scenarios.map((item) => (
          <button
            key={item.id}
            type="button"
            className="scenario-tab"
            aria-pressed={item.id === activeScenarioId}
            onClick={() => onSelectScenario(item.id)}
          >
            {item.title}
          </button>
        ))}
      </div>

      <div className="wechat-messages" ref={listRef}>
        {messages.map((msg) => {
          const liveSticker = msg.stickerId
            ? stickers.find((s) => s.id === msg.stickerId) || msg.stickerSnapshot
            : msg.stickerSnapshot;
          return (
            <div
              key={msg.id}
              className={`chat-row${msg.sender === 'me' ? ' is-me' : ''}`}
            >
              <div className="chat-avatar" aria-hidden="true">
                {msg.sender === 'me' ? '我' : scenario.contactName.slice(0, 1)}
              </div>
              {msg.kind === 'sticker' && liveSticker ? (
                <div className="chat-sticker-wrap">
                  <StickerCanvas sticker={liveSticker} size={132} animated />
                </div>
              ) : (
                <div className="chat-bubble">{msg.text}</div>
              )}
            </div>
          );
        })}
      </div>

      <div className="wechat-dock">
        <div className="wechat-quick-strip" aria-label="点击快捷试发表情">
          {stickers.map((item) => (
            <button
              key={item.id}
              type="button"
              className="quick-sticker-btn"
              title={`发送「${item.text || item.name}」`}
              onClick={() => onSendSticker(item)}
            >
              <StickerCanvas sticker={item} size={52} animated={false} />
            </button>
          ))}
        </div>

        <div className="wechat-input-row">
          <input
            type="text"
            value={customLine}
            placeholder="模拟对方说一句话，再发表情怼回去…"
            onChange={(e) => setCustomLine(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                submitCustom();
              }
            }}
          />
          <button type="button" className="wechat-send-btn" onClick={submitCustom}>
            对方发话
          </button>
        </div>
      </div>
    </aside>
  );
}
