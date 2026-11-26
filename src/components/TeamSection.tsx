"use client";

import { useState, type CSSProperties } from "react";
import Image from "next/image";
import Reveal from "@/components/Reveal";
import { TEAM_MEMBERS, type TeamMember } from "@/lib/teamMembers";

function MemberCard({ member }: { member: TeamMember }) {
  const [imgFailed, setImgFailed] = useState(false);
  const showPhoto = Boolean(member.photo) && !imgFailed;

  return (
    <article
      className="ed-team-card"
      style={{ "--member-accent": member.accentColor } as CSSProperties}
    >
      <div className="ed-team-avatar-wrap">
        <div className={`ed-team-avatar ${showPhoto ? "has-photo" : ""}`}>
          {showPhoto ? (
            <Image
              src={member.photo}
              alt={`Foto ${member.name}`}
              fill
              sizes="72px"
              className="ed-team-photo"
              onError={() => setImgFailed(true)}
            />
          ) : (
            <span className="ed-team-initials" aria-hidden="true">
              {member.initials}
            </span>
          )}
        </div>
        <span className="ed-team-index mono">{member.order}</span>
      </div>

      <div className="ed-team-body">
        <h3>{member.name}</h3>
        <p className="ed-team-nim mono">{member.nim}</p>
        <p className="ed-team-role">{member.role}</p>
      </div>
    </article>
  );
}

export default function TeamSection() {
  return (
    <section
      className="ed-section ed-team"
      id="tim-peneliti"
      aria-labelledby="team-section-title"
    >
      <div className="ed-section-head">
        <div>
          <p className="ed-eyebrow">Tim Mahasiswa · Aljabar Linier</p>
          <h2 id="team-section-title">Enam anggota pengembang.</h2>
        </div>
        <p className="ed-section-lead">
          Disusun sebagai proyek akhir mata kuliah Aljabar Linier — mencakup
          instrumentasi sensor PZEM, formulasi NMF, kalibrasi beban, dan
          evaluasi data nyata.
        </p>
      </div>

      <div className="ed-team-grid">
        {TEAM_MEMBERS.map((member, index) => (
          <Reveal key={member.id} delay={index * 50}>
            <MemberCard member={member} />
          </Reveal>
        ))}
      </div>
    </section>
  );
}
