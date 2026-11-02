import type { Metadata } from "next";
import { Manrope, Newsreader } from "next/font/google";
import Script from "next/script";
import { Toaster } from "sonner";
import "./globals.css";

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
});

const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
  style: ["normal", "italic"],
});

export const metadata: Metadata = {
  title: "1% Better",
  description: "Small progress compounds.",
};

// Novus by Pendo install snippet. The key is the public, client-side Pendo API key.
const PENDO_INSTALL_SNIPPET = `
(function(apiKey){
    (function(p,e,n,d,o){var v,w,x,y,z;o=p[d]=p[d]||{};o._q=o._q||[];
    v=['initialize','identify','updateOptions','pageLoad','track', 'trackAgent'];for(w=0,x=v.length;w<x;++w)(function(m){
    o[m]=o[m]||function(){o._q[m===v[0]?'unshift':'push']([m].concat([].slice.call(arguments,0)));};})(v[w]);
    y=e.createElement(n);y.async=!0;y.src='https://cdn.pendo.io/agent/static/'+apiKey+'/pendo.js';
    z=e.getElementsByTagName(n)[0];z.parentNode.insertBefore(y,z);})(window,document,'script','pendo');
})('c71125d4-368c-47bd-af03-a4e247c12e51');
`;

// Boots Pendo exactly once per page load with an anonymous visitor; the signed-in
// user is attached later via pendo.identify (see src/app/app/layout.tsx).
const PENDO_INITIALIZE = `pendo.initialize({ visitor: { id: "" } });`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${manrope.variable} ${newsreader.variable} h-full antialiased`}
    >
      <head>
        <Script id="pendo-install" strategy="beforeInteractive">
          {PENDO_INSTALL_SNIPPET}
        </Script>
        <Script id="pendo-initialize" strategy="beforeInteractive">
          {PENDO_INITIALIZE}
        </Script>
      </head>
      <body className="min-h-full bg-background text-foreground">
        {children}
        <Toaster
          position="top-center"
          richColors
          toastOptions={{
            className: "border border-line bg-card text-foreground",
          }}
        />
      </body>
    </html>
  );
}
