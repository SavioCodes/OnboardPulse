type AlertProps = {
  type?: "error" | "success" | "info" | "warning";
  message: string | null;
};

export function Alert({ type = "info", message }: AlertProps) {
  if (!message) return null;
  const tone =
    type === "error"
      ? "bg-red-50 text-red-800 border-red-200"
      : type === "success"
      ? "bg-green-50 text-green-800 border-green-200"
      : type === "warning"
      ? "bg-amber-50 text-amber-800 border-amber-200"
      : "bg-blue-50 text-blue-800 border-blue-200";

  return (
    <div className={`rounded-lg border px-3 py-2 text-sm ${tone}`}>
      {message}
    </div>
  );
}
