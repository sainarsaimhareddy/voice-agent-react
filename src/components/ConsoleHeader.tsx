import { Clock3 } from "lucide-react";

export function ConsoleHeader({
  orgName,
  campaignName,
  timeZone,
  stage,
  actions,
  heading,
}: {
  orgName: string;
  campaignName: string;
  timeZone: string;
  stage: string;
  actions: React.ReactNode;
  heading: React.Ref<HTMLHeadingElement>;
}) {
  const choosing = stage === "Choose audience";
  return (
    <>
      <div className="console-breadcrumb">
        <nav aria-label="Breadcrumb">
          <ol>
            <li>{orgName}</li>
            <li>Campaigns</li>
            <li aria-current="page">{choosing ? "Campaign audience" : stage}</li>
          </ol>
        </nav>
        <span className="console-timezone">
          <Clock3 aria-hidden />
          {timeZone}
        </span>
      </div>
      <header className="campaign-header">
        <div>
          <p className="campaign-kicker">{choosing ? "Audience builder" : campaignName}</p>
          <h1 ref={heading} tabIndex={-1} id="stage-title">
            {choosing ? campaignName : stage}
          </h1>
          <p>
            {choosing
              ? "Choose campaign leads for a reviewed draft."
              : stage === "Draft saved"
                ? "Campaign draft"
                : "Verify the exact audience and instructions."}
          </p>
        </div>
        <div className="campaign-actions">{actions}</div>
      </header>
    </>
  );
}
