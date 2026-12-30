const { chromium } = require("playwright");
const assert = require("node:assert/strict");
async function run() {
  const browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || "msedge",
  });
  const p = await browser.newPage({ viewport: { width: 1366, height: 850 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text().slice(0, 300));
  });
  p.setDefaultTimeout(12000);
  const button = (name, scope = p) =>
    scope
      .getByRole("button", { name, exact: typeof name === "string" })
      .and(scope.locator("button:not(.checkbox)"))
      .first()
      .click();
  const d = p.locator("dialog");
  const btn = (n) => button(n, d);
  const fill = (name, v) => d.locator('[name="' + name + '"]').fill(v);
  const data = () =>
    p.evaluate(() => JSON.parse(localStorage.getItem("identifiable:demo:v1")));
  const wait = async (f) => {
    await p.waitForFunction(f);
  };
  const link = async (name) => {
    await p.evaluate((name) => (location.hash = name), name);
    await p.waitForTimeout(250);
  };
  try {
    await p.goto("http://localhost:" + (process.argv[2] || 3040), {
      timeout: 120000,
    });
    await p.waitForSelector(".hero", { timeout: 30000 });
    await button("Create");
    await button("New project");
    await fill("name", "North Star");
    await fill("client", "Pilot Corp");
    await btn("Create project");
    await button("New brief");
    await fill("name", "Pilot brief");
    await fill("body", "Design a pilot survey. Invite twelve pilot teams.");
    await btn("Save brief");
    await btn("Analyse brief");
    await btn("Create selected tasks");
    await button(/Design a pilot survey/);
    await btn("Generate draft");
    await btn("Submit for approval");
    await button(/Approvals/, p.locator("nav"));
    await button(/Design a pilot survey/);
    await btn("Inspect original draft and sources");
    await d
      .locator(".dialogpane:visible")
      .getByText("Pilot brief")
      .first()
      .waitFor();
    await d.getByText("Original source text").click();
    assert((await d.innerText()).includes("Invite twelve pilot teams"));
    await btn("Back");
    await d.locator("textarea").fill("Specify the customer segment");
    await btn("Request changes");
    await link("Tasks");
    await button(/Design a pilot survey/);
    await d.getByText("Specify the customer segment").waitFor();
    await d
      .locator('[aria-label="Task output"]')
      .fill("Survey for first-time buyers");
    await btn("Submit for approval");
    await link("Approvals");
    await button(/Design a pilot survey/);
    await btn("Approve");
    await p.waitForTimeout(300);
    let db = await data();
    assert.equal(
      db.tasks.find((t) => t.name === "Design a pilot survey").status,
      "Done",
    );
    assert(
      db.docs.some(
        (d) =>
          d.kind === "Decision" && d.body === "Survey for first-time buyers",
      ),
    );
    console.log(
      "PASS intake, analysis, assignment, generation, provenance, revision, approval and memory",
    );
    await link("Insights");
    await button("Record outcome");
    await fill("name", "Activation");
    await fill("base", "23");
    await fill("target", "52");
    await fill("value", "47");
    await fill("lesson", "Reminders worked");
    await btn("Record outcome");
    await p.reload();
    await p.getByText("Reminders worked").waitFor();
    assert(
      (await data()).docs.some(
        (d) => d.kind === "Learning" && d.body === "Reminders worked",
      ),
    );
    console.log("PASS outcome, learning and persistence");
    await link("Knowledge/Connections");
    await p.getByText("Project connections").waitFor();
    await button(/Activation/);
    await d.getByText("Reminders worked").waitFor();
    await btn("Close");
    await link("Approvals");
    await button(/Draft launch announcement/);
    await btn("Reject");
    await d.getByText("Explain what needs to change").waitFor();
    await d.locator("textarea").fill("Await the new product name");
    await btn("Reject");
    await link("Approvals/Rejected");
    await p.getByText("Draft launch announcement", { exact: true }).waitFor();
    console.log(
      "PASS knowledge connections and rejection with required feedback",
    );
    await link("Overview");
    await p
      .getByPlaceholder("Ask Insighto", { exact: false })
      .fill("What projects are at risk?");
    await p.locator(".ask input").press("Enter");
    await d.getByText(/2 projects at risk/).waitFor();
    await btn("Helpful");
    await btn("Close");
    await p.keyboard.press("Control+k");
    await d.locator("input").fill("North Star");
    await d.locator("input").press("Enter");
    await p.getByRole("heading", { name: "North Star" }).waitFor();
    await link("Tasks/Blocked");
    await button(/Schedule beta test/);
    assert(await d.getByText(/Waiting for/).isVisible());
    await btn("Close");
    await link("Integrations");
    await button(/SharePoint/);
    await btn("Retry sync");
    await p.waitForTimeout(200);
    assert.equal((await data()).connections[2].status, "Connected");
    console.log(
      "PASS assistant, feedback, search, dependency, connector retry",
    );
    await button("Create");
    await button("New document");
    await fill("name", "Private test");
    await fill("body", "Hidden");
    await d.locator("input[type=checkbox]").check();
    await btn("Save document");
    await btn("Close");
    await button(/Olivia Bennett/, p.locator("aside"));
    await btn(/Maya Chen/);
    await link("Knowledge");
    assert.equal(await p.getByText("Private test").count(), 0);
    await link("Approvals");
    await button(/Finalise logo concepts/);
    assert.equal(await d.getByText("Approve", { exact: true }).count(), 0);
    await btn("Close");
    console.log("PASS local role and note visibility");
    await link("Inbox");
    await button(/Checkout success dropped/);
    await button("Create Jira ticket");
    await d.locator('[name="owner"]').selectOption("5");
    await d.locator('[name="priority"]').selectOption("High");
    await btn("Create ticket");
    await button("Post to Slack");
    await button("Check recovery");
    await button("Save result");
    await button("View saved result");
    await d.getByText("97%", { exact: true }).waitFor();
    await btn("Close");
    assert(
      (await data()).tasks.some(
        (t) => t.ticket === "PAY-184" && t.owner === 5 && t.posted && t.result,
      ),
    );
    console.log("PASS connected checkout demo");
    await link("Tasks");
    await p.getByLabel("Sort tasks").selectOption("Priority");
    await p.getByLabel("Assignee").selectOption("5");
    await button("Completed");
    assert.equal(await p.getByLabel("Assignee").inputValue(), "5");
    await button("Clear filters");
    await link("Overview");
    await button("Customise workspace");
    await btn("Dark");
    await btn("Compact");
    await btn("Larger text");
    await d.getByRole("switch", { name: "AI activity" }).click();
    await btn("Done");
    await p.reload();
    await p.waitForSelector(".hero");
    assert.equal(await p.locator("html").getAttribute("data-theme"), "dark");
    assert.equal(await p.locator("html").getAttribute("data-size"), "105");
    assert.equal(await p.getByText("AI activity", { exact: true }).count(), 0);
    await button("Customise workspace");
    await btn("Reset appearance");
    await btn("Done");
    console.log("PASS display preferences and filter changes");
    for (let w of [1280, 393, 360]) {
      await p.setViewportSize({ width: w, height: 800 });
      for (let path of [
        "Overview",
        "Inbox",
        "Inbox/checkout",
        "Projects",
        "Projects/p0",
        "Tasks",
        "Approvals",
        "Knowledge",
        "Knowledge/Connections",
        "AI workforce",
        "Insights",
        "People",
        "Integrations",
        "Activity log",
        "Settings",
      ]) {
        await link(path);
        assert(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth + 1,
          ),
          path + " overflow at " + w,
        );
      }
    }
    console.log("PASS responsive routes");
    assert.deepEqual(errors, []);
  } catch (e) {
    console.error("Errors", errors);
    console.error((await p.locator("body").innerText()).slice(-1400));
    await p.screenshot({ path: "checks/failure.png" });
    throw e;
  } finally {
    await browser.close();
  }
}
run();
