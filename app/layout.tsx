import "@fontsource-variable/inter";
import "@fontsource-variable/manrope";
import "./style.css";
import "./responsive.css";
import "./appearance.css";
import "./controls.css";
import "./inbox.css";
export const metadata = {
  title: "Identifiable | Workspace",
  description:
    "Organise your projects, decisions and knowledge in one workspace.",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
