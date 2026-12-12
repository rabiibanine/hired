/** The privacy note under every AI tool: what the user sends leaves the server for the AI provider. */
export default function AiNotice({ children }) {
  return (
    <p className="text-xs text-text-subtle">
      Sent to the AI service set up on the server (Google Gemini or OpenRouter). Free tiers may use what you send to
      improve their products{children}
    </p>
  );
}
