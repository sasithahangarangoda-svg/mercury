type AuthBrandCopyProps = {
  title: string;
  titleLine2?: string;
  description?: string;
};

export function AuthBrandCopy({
  title,
  titleLine2,
  description,
}: AuthBrandCopyProps) {
  return (
    <div className="auth-brand-copy">
      <h1 className="auth-headline">
        {title}
        {titleLine2 ? <span className="block">{titleLine2}</span> : null}
      </h1>
      {description ? <p className="auth-lede">{description}</p> : null}
    </div>
  );
}
