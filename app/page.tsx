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
        <section id="how-it-works" className="how-section container"><div className="section-intro"><span className="eyebrow">LESS SETUP. MORE POSSIBILITY.</span><h2>Your tools follow you.</h2><p>Stop setting up the same servers in every new AI app.</p></div><div className="feature-grid"><Card><span className="feature-icon"><Icon name="plus" /></span><h3>Add your servers</h3><p>Connect remote MCP servers with an API key or their OAuth sign-in flow.</p><span className="step-number">01</span></Card><Card><span className="feature-icon"><Icon name="link" /></span><h3>Copy one gateway URL</h3><p>Point your AI clients to Kozar. Sign in with OAuth or use a gateway token.</p><span className="step-number">02</span></Card><Card><span className="feature-icon"><Icon name="grid" /></span><h3>Keep everything together</h3><p>Test connections, manage access, and use tools from all your connected servers.</p><span className="step-number">03</span></Card></div></section>
      </main>
      <footer className="site-footer container"><Brand /><span>One gateway for your AI workspace.</span><Link href="/dashboard">Open your workspace <Icon name="arrow" /></Link></footer>
    </div>
  );
}
