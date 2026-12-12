import Logo from "@/components/ui/Logo";
import Link from "next/link";
import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { ThemeSwitcher } from "@/components/hangry-ui/components/theme-switcher";

export default function Home() {
  return (
    <div className="landing">
      <header className="site-header container"><Brand /><nav aria-label="Main navigation"><a href="#how-it-works">How it works</a><ThemeSwitcher /><Link href="/dashboard" className="nav-signin">Sign in <Icon name="arrow" /></Link></nav></header>
      <main>
        <section className="hero container">
          <h1>All your MCP tools.<br /><span>One gateway.</span></h1>
          <p>Connect your servers to Kozar once. Use the same URL in every AI client to access your tools.</p>
          <div className="hero-actions">
            <Button href="/dashboard">Set up your gateway</Button>
            <Button href="#how-it-works" variant="secondary">How it works</Button>
          </div>
        </section>
        <section id="how-it-works" className="gateway-diagram container" aria-labelledby="diagram-title">
          <div className="section-intro">
            <h2 id="diagram-title">How Kozar connects your tools</h2>
            <p>Each AI client connects to Kozar. Kozar routes each tool request to the right MCP server.</p>
          </div>
          <div className="network-card" role="img" aria-label="AI clients connect to Kozar, which connects to your MCP servers">
            <div className="network-heading"><span>YOUR CONNECTED WORKSPACE</span><span className="small-label">ONE ENDPOINT</span></div>
            <div className="network-row"><span className="network-node"><span className="node-initial">AI</span>AI client</span><span className="network-line" /><span className="network-node"><span className="node-initial">AI</span>AI client</span></div>
            <div className="network-trunk" /><div className="network-hub"><Logo alt="" className="hub-symbol" /><div><strong>kozar.</strong><span>Your MCP gateway</span></div><span className="status-dot" /></div><div className="network-trunk" />
            <div className="network-servers">{["Code & projects", "Knowledge", "Your tools"].map((name) => <div className="server-node" key={name}><Icon name="server" /><span>{name}</span><small>MCP server</small></div>)}</div>
            <div className="network-footer"><Icon name="link" /><code>/api/mcp</code><span>One connection. All your tools.</span></div>
          </div>
        </section>
        <section className="how-section container">
          <div className="section-intro"><h2>Set up your gateway in three steps</h2></div>
          <div className="feature-grid"><Card><span className="feature-icon"><Icon name="plus" /></span><h3>Add your servers</h3><p>Connect remote MCP servers with an API key or their OAuth sign-in flow.</p><span className="step-number">01</span></Card><Card><span className="feature-icon"><Icon name="link" /></span><h3>Copy one gateway URL</h3><p>Point your AI clients to Kozar. Sign in with OAuth or use a gateway token.</p><span className="step-number">02</span></Card><Card><span className="feature-icon"><Icon name="grid" /></span><h3>Keep everything together</h3><p>Test connections, manage access, and use tools from all your connected servers.</p><span className="step-number">03</span></Card></div></section>
      </main>
      <footer className="site-footer container"><Brand /><span>One gateway for your AI workspace.</span><Link href="/dashboard">Open your workspace <Icon name="arrow" /></Link></footer>
    </div>
  );
}
