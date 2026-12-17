import { useState } from "react";
import type { Route } from "./+types/home";
import { InvitationOpening } from "~/components/InvitationOpening";
import { RSVPPage } from "~/components/RSVPPage";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Opeoluwa & Obademilade — #TheRoyalO" },
    {
      name: "description",
      content:
        "Together with their families, Opeoluwa & Obademilade invite you.",
    },
  ];
}

export default function Home() {
  const [replayKey, setReplayKey] = useState(0);
  const [hasOpenedInvitation, setHasOpenedInvitation] = useState(false);

  const handleReplay = () => {
    setHasOpenedInvitation(false);
    setReplayKey((k) => k + 1);
  };

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden bg-[#F7F3E9]">
      {/* RSVP Page Content revealed after opening */}
      <RSVPPage
        onReplayOpening={handleReplay}
        isOpeningComplete={hasOpenedInvitation}
      />

      {/* Side-Sliding Invitation Flap Opening */}
      <InvitationOpening
        key={replayKey}
        onOpened={() => setHasOpenedInvitation(true)}
      />
    </div>
  );
}
