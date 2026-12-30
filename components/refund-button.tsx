"use client";

export function RefundButton({ name }: { name: string }) {
  return (
    <button
      type="submit"
      className="link tap cursor-pointer"
      onClick={(e) => {
        if (!confirm(`Have you already refunded ${name} in the PayU Dashboard? This frees the seat. It does not send any money.`)) e.preventDefault();
      }}
    >
      Mark refunded
    </button>
  );
}
