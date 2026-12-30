import Script from "next/script";

/** Loads only when NEXT_PUBLIC_GA_ID (G-XXXXXXX) is set. */
export const GA_ID = /^G-[A-Z0-9]+$/.exec(process.env.NEXT_PUBLIC_GA_ID ?? "")?.[0];

export function GoogleAnalytics() {
  if (!GA_ID) return null;
  return (
    <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" />
      <Script id="ga4" strategy="afterInteractive">
        {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${GA_ID}');`}
      </Script>
    </>
  );
}
