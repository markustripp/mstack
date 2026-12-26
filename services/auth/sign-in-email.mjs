import { render } from "@react-email/render";
import { createElement as h } from "react";

export const linkMinutes = 10;

export async function signInEmail(brand, url) {
  const subject = `Sign in to ${brand}`;
  const expiry = `This link expires in ${linkMinutes} minutes.`;
  const text = `${subject}:\n\n${url}\n\n${expiry} If you didn't request this email, you can ignore it.`;
  const muted = { color: "#686868", fontSize: 13, lineHeight: "20px" };
  const cell = (style, ...children) => h("td", { style }, ...children);
  const html = await render(
    h("html", { lang: "en" },
      h("head", null,
        h("meta", { name: "viewport", content: "width=device-width, initial-scale=1" }),
        h("title", null, subject),
      ),
      h("body", { style: { backgroundColor: "#f5f5f5", fontFamily: "Arial, Helvetica, sans-serif", color: "#171717", margin: 0, padding: "32px 8px" } },
        h("div", { style: { display: "none", maxHeight: 0, overflow: "hidden" } },
          `Your one-time link is valid for ${linkMinutes} minutes.`),
        h("table", { role: "presentation", align: "center", width: "100%", cellSpacing: 0, cellPadding: 0,
          style: { maxWidth: 640, margin: "0 auto", backgroundColor: "#ffffff", padding: "0 4%" } },
          h("tbody", null,
            h("tr", null, cell({ padding: "24px 8px", fontWeight: 700, fontSize: 17 }, brand),
              cell({ ...muted, textAlign: "right", paddingRight: 8 }, "Account access")),
            h("tr", null, h("td", { colSpan: 2, align: "center", style: { backgroundColor: "#f6f6f6", borderRadius: 8, padding: "52px 16px" } },
              h("div", { style: { backgroundColor: "#171717", color: "#ffffff", width: 46, lineHeight: "46px", fontSize: 24, fontWeight: 700, borderRadius: 12, margin: "0 auto" } }, brand.slice(0, 1).toUpperCase()),
              h("h1", { style: { fontSize: 28, lineHeight: "34px", letterSpacing: "-1px", margin: "20px 0 12px" } }, subject),
              h("p", { style: { color: "#545454", fontSize: 16, lineHeight: "24px", margin: "0 0 28px" } },
                "Use this one-time link to continue.", h("br"), `It expires in ${linkMinutes} minutes.`),
              h("a", { href: url, style: { display: "inline-block", backgroundColor: "#171717", color: "#ffffff", borderRadius: 6, border: "solid #171717", borderWidth: "13px 32px", fontSize: 15, fontWeight: 600, textDecoration: "none" } }, "Sign in"),
            )),
            h("tr", null, h("td", { colSpan: 2, style: { ...muted, textAlign: "center", padding: "24px 8px" } },
              "If you didn’t request this email, you can ignore it.")),
          ),
        ),
      ),
    ),
  );
  return { subject, text, html };
}
