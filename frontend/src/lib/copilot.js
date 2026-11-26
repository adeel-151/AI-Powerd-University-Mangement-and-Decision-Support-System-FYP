/**
 * UniSmart AI - Global Copilot Event Trigger Helper
 * Dispatches an event to open the AI Copilot widget with an optional preset prompt
 */
export function openAiCopilot(prompt = '') {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('unismart:open-copilot', {
        detail: { prompt },
      })
    );
  }
}
