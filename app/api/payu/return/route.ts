/**
 * Where PayU sends the student after paying or giving up. PayU may arrive with a POST, which
 * carries no login cookie, so answer with a 303: the browser then opens "My seat" with a GET.
 * Nothing in this request is trusted. "My seat" asks PayU about the payment.
 */
const toMySeat = () => new Response(null, { status: 303, headers: { Location: "/dashboard" } });

export const GET = toMySeat;
export const POST = toMySeat;
