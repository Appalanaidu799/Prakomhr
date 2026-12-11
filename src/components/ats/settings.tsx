import type { ReactElement } from "react";
import { Building2, Phone, Mail, ShieldCheck } from "lucide-react";
import { Brand } from "./brand";
import { AccessTroubleshooting } from "./access-troubleshooting";
import { SupabaseConnectionPanel } from "./supabase-connection-panel";

export function CompanySettings(): ReactElement {
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">WORKSPACE SETTINGS</div>
          <h1>Settings</h1>
          <p>Your company and workspace information.</p>
        </div>
      </div>
      <section className="company-settings">
        <div className="settings-heading">
          <h2>Company information</h2>
          <p>PRAKOM’s official contact details</p>
        </div>
        <div className="settings-company">
          <Brand />
          <div>
            <h3>PRAKOM uPVC Windows & Doors</h3>
            <p>FOR QUALITY HOMES</p>
          </div>
        </div>
        <dl className="company-details">
          <div>
            <dt>
              <Building2 size={18} />
              Company name
            </dt>
            <dd>PRAKOM uPVC Windows & Doors</dd>
          </div>
          <div>
            <dt>
              <Phone size={18} />
              Contact number
            </dt>
            <dd>
              <a href="tel:9100107843">9100107843</a>
            </dd>
          </div>
          <div>
            <dt>
              <Mail size={18} />
              HR email
            </dt>
            <dd>
              <a href="mailto:hr@prakom.in">hr@prakom.in</a>
            </dd>
          </div>
        </dl>
        <div className="settings-security">
          <ShieldCheck size={19} />
          <div>
            Private recruitment workspace<p>Access is restricted to the authorized PRAKOM admin.</p>
          </div>
        </div>
      </section>
      <SupabaseConnectionPanel />
      <AccessTroubleshooting />
    </>
  );
}
