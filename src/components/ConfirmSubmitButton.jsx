"use client";

export default function ConfirmSubmitButton({
  children,
  className,
  confirmMessage = "این عملیات برگشت‌ناپذیر است. ادامه می‌دهید؟",
}) {
  return (
    <button
      type="submit"
      className={className}
      onClick={(event) => {
        if (!window.confirm(confirmMessage)) event.preventDefault();
      }}
    >
      {children}
    </button>
  );
}
