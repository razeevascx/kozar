import { Brand } from "@/components/brand";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/hangry-ui/components/button";
import { Icon } from "@/components/ui/icon";

export function SetupState({ missing }: Readonly<{ missing: string[] }>) {
  return (
    <div className="setup-page">
      <header className="site-header container">
        <Brand />
      </header>
      <main className="setup-main">
        <Card>
          <span className="feature-icon">
            <Icon name="server" />
          </span>
          <span className="eyebrow">WORKSPACE SETUP</span>
          <h1>
            A few connections
            <br />
            behind the scenes.
          </h1>
          <p>
            Kozar needs its authentication and database configuration before you
            can open your workspace.
          </p>
          <div className="setup-requirements">
            <h2>Missing configuration</h2>
            <ul>
              {missing.map((key) => (
                <li key={key}>
                  <code>{key}</code>
                </li>
              ))}
            </ul>
          </div>
          <p className="small muted">
            Set these values in <code>.env.local</code>, run the database
            migration described in the README, then restart the app.
          </p>
          <Button href="/" variant="secondary">
            Back to Kozar
            <Icon name="arrow" />
          </Button>
        </Card>
      </main>
    </div>
  );
}
