import Image from "next/image";

import { AuthBrandCopy } from "@/components/auth/auth-brand-copy";
import { BrandMark } from "@/components/auth/brand-mark";
import { HermesWingConstellation } from "@/components/auth/hermes-wing-constellation";

type AuthVisualPanelProps = {
  title: string;
  titleLine2?: string;
  description?: string;
  footer?: string;
};

export function AuthVisualPanel({
  title,
  titleLine2,
  description,
  footer,
}: AuthVisualPanelProps) {
  return (
    <section className="auth-visual">
      <div className="auth-visual-content">
        <BrandMark />
        <AuthBrandCopy
          title={title}
          titleLine2={titleLine2}
          description={description}
        />
        {footer ? <p className="auth-visual-footer">{footer}</p> : null}
      </div>

      <div className="auth-constellation-wrap" aria-hidden="true">
        <HermesWingConstellation />
      </div>

      <div className="auth-logo-bg" aria-hidden="true">
        <Image
          src="/logo.png"
          alt=""
          width={520}
          height={520}
          className="auth-logo-bg-image"
          priority
        />
      </div>
    </section>
  );
}
