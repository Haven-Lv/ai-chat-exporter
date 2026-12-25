import { collectConversation } from './core/collector';
import { matchSite } from './sites';
import { openExportModal } from './ui/exportModal';
import { mountFloatingButton } from './ui/floatingButton';

function bootstrap(): void {
  const site = matchSite(location.href);
  if (!site) return;

  let busy = false;
  const button = mountFloatingButton(site, async () => {
    if (busy) return;
    busy = true;
    button.setBusy('采集中...');
    try {
      const result = await collectConversation(document, site, {
        expandThinking: false,
        onProgress: (msg) => button.setBusy(msg.slice(0, 14)),
      });
      if (result.turns.length === 0) {
        alert(`[${site.label}] 当前页面未检测到可导出的对话消息，请确认已进入具体会话页。`);
        return;
      }
      openExportModal({
        site,
        title: result.title,
        turns: result.turns,
        hasAnyThinking: result.hasAnyThinking,
        onRecollectWithExpand: site.expandTriggerSelector
          ? () => collectConversation(document, site, { expandThinking: true })
          : undefined,
      });
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      alert(`[${site.label}] 采集对话失败：${msg}`);
    } finally {
      busy = false;
      button.setBusy(null);
    }
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap, { once: true });
} else {
  bootstrap();
}
