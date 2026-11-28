
import { createClient } from "@/lib/supabase/server";

const AUTOMATIONS = [
  {
    type: "abandoned_cart_detected",
    name: "Abandoned Cart Detection",
    description: "Identifies carts inactive for at least 30 minutes.",
    schedule: "Every 5 minutes",
  },
  {
    type: "post_purchase_followup",
    name: "Post-Purchase Follow-up",
    description: "Records follow-up automation after purchases.",
    schedule: "Every hour",
  },
  {
    type: "campaign_execution",
    name: "Marketing Campaigns",
    description: "Executes scheduled simulated marketing campaigns.",
    schedule: "Every 15 minutes",
  },
];

function formatDate(value) {
  if (!value) return "No executions yet";

  return new Date(value).toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getStatusClass(status) {
  if (status === "completed") return "automation-status success";
  if (status === "failed") return "automation-status failed";
  return "automation-status pending";
}

export default async function AutomationsPage() {
  const supabase = await createClient();

  if (!supabase) {
    return <div className="automation-page">Supabase is not configured.</div>;
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return <div className="automation-page">Please sign in.</div>;
  }

  const { data: isAdmin } = await supabase.rpc("is_admin");

  if (!isAdmin) {
    return <div className="automation-page">Access denied.</div>;
  }

  const { data: logs, error } = await supabase
    .from("automation_logs")
    .select("id, user_id, automation_type, status, details, executed_at")
    .order("executed_at", { ascending: false })
    .limit(100);

  if (error) {
    return (
      <div className="automation-page">
        <h1>Automations</h1>
        <p>Unable to load automation records: {error.message}</p>
      </div>
    );
  }

  const records = logs || [];

  const completed = records.filter(
    (log) => log.status === "completed"
  ).length;

  const failed = records.filter(
    (log) => log.status === "failed"
  ).length;

  const latestExecution = records[0]?.executed_at || null;

  return (
    <div className="automation-page">
      <div className="automation-header">
        <div>
          <span className="automation-eyebrow">GROWTH MANAGEMENT</span>
          <h1>Automations</h1>
          <p>
            Monitor scheduled workflows and review their execution history.
          </p>
        </div>

        <span className="automation-live-label">
          DATABASE MONITORING
        </span>
      </div>

      <div className="automation-stats">
        <div className="automation-stat-card">
          <span>Recorded executions</span>
          <strong>{records.length}</strong>
          <small>Latest 100 records</small>
        </div>

        <div className="automation-stat-card">
          <span>Completed</span>
          <strong className="automation-green">{completed}</strong>
          <small>Successful recorded executions</small>
        </div>

        <div className="automation-stat-card">
          <span>Failed</span>
          <strong className="automation-red">{failed}</strong>
          <small>Failed recorded executions</small>
        </div>

        <div className="automation-stat-card">
          <span>Latest execution</span>
          <strong className="automation-date">
            {latestExecution ? formatDate(latestExecution) : "None"}
          </strong>
          <small>Most recent database record</small>
        </div>
      </div>

      <section className="automation-section">
        <div className="automation-section-heading">
          <div>
            <h2>Automation workflows</h2>
            <p>Overview of the workflows configured in OnionFrys.</p>
          </div>
          <span>{AUTOMATIONS.length} workflows</span>
        </div>

        <div className="automation-workflow-grid">
          {AUTOMATIONS.map((automation) => {
            const matchingLogs = records.filter(
              (log) => log.automation_type === automation.type
            );

            const latest = matchingLogs[0];

            return (
              <div className="automation-workflow-card" key={automation.type}>
                <div className="automation-workflow-top">
                  <div>
                    <h3>{automation.name}</h3>
                    <p>{automation.description}</p>
                  </div>

                  <span className="automation-icon">↻</span>
                </div>

                <div className="automation-workflow-info">
                  <div>
                    <span>Schedule</span>
                    <strong>{automation.schedule}</strong>
                  </div>

                  <div>
                    <span>Recorded executions</span>
                    <strong>{matchingLogs.length}</strong>
                  </div>

                  <div>
                    <span>Last execution</span>
                    <strong>{latest ? formatDate(latest.executed_at) : "No records"}</strong>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="automation-section">
        <div className="automation-section-heading">
          <div>
            <h2>Recent execution history</h2>
            <p>Latest automation activity recorded in Supabase.</p>
          </div>
          <span>{records.length} records</span>
        </div>

        <div className="automation-table-wrap">
          <table className="automation-table">
            <thead>
              <tr>
                <th>Automation</th>
                <th>Status</th>
                <th>Customer ID</th>
                <th>Execution time</th>
              </tr>
            </thead>

            <tbody>
              {records.map((log) => {
                const automation = AUTOMATIONS.find(
                  (item) => item.type === log.automation_type
                );

                return (
                  <tr key={log.id}>
                    <td>
                      <strong>
                        {automation?.name || log.automation_type}
                      </strong>
                    </td>

                    <td>
                      <span className={getStatusClass(log.status)}>
                        {log.status}
                      </span>
                    </td>

                    <td>
                      {log.user_id
                        ? `${log.user_id.slice(0, 8)}...`
                        : "System"}
                    </td>

                    <td>{formatDate(log.executed_at)}</td>
                  </tr>
                );
              })}

              {records.length === 0 && (
                <tr>
                  <td colSpan="4" className="automation-empty">
                    No automation executions have been recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <p className="automation-note">
        Monitoring only. This page reads existing automation logs. It does not
        execute, modify, pause or send automation actions.
      </p>
    </div>
  );
}
