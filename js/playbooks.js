const BreachData = {
  vectors: {
    pii_leak: {
      label: "Database / Customer PII Exfiltration",
      compliance: "High statutory exposure: Preserve DB query logs, calculate exact affected records, and prepare CERT-In / Data Protection escalation.",
      steps: [
        {
          id: "pii_1",
          phase: "Contain",
          window: "0–15 MIN",
          title: "Isolate Exposed Database & Rotate Connection Secrets",
          desc: "Restrict database security groups to internal bastion hosts only and rotate all DB passwords & API service tokens.",
          forensicTip: "Capture active connection IP list before terminating rogue database sessions."
        },
        {
          id: "pii_2",
          phase: "Contain",
          window: "15–30 MIN",
          title: "Revoke Active Session Tokens & Enforce Privileged MFA",
          desc: "Invalidate active JWT/Redis sessions and force immediate credential + MFA reset for all admin accounts.",
          forensicTip: "Keep emergency break-glass admin credentials verified offline."
        },
        {
          id: "pii_3",
          phase: "Forensics",
          window: "30–60 MIN",
          title: "Archive WAF, API Gateway & Database Audit Logs",
          desc: "Export raw access logs, egress flow logs, and slow-query logs into immutable read-only storage with SHA-256 checksums.",
          forensicTip: "Never modify, filter, or re-save original log files; preserve raw timestamps."
        },
        {
          id: "pii_4",
          phase: "Forensics",
          window: "60–90 MIN",
          title: "Quantify Compromised Tables & Affected Customer Records",
          desc: "Analyze executed SELECT/COPY queries to verify exact fields exposed (names, emails, phone numbers, KYC IDs).",
          forensicTip: "Log verified row counts rather than rough estimates for regulatory filings."
        },
        {
          id: "pii_5",
          phase: "Escalate",
          window: "MANDATORY",
          title: "Brief Legal Counsel & Submit Regulatory Notification",
          desc: "Transmit structured incident summary to DPO/Legal for statutory reporting within the mandatory compliance window.",
          forensicTip: "Record exact timestamp of legal and regulatory submissions in the audit timeline."
        },
        {
          id: "pii_6",
          phase: "Escalate",
          window: "RECOVERY",
          title: "Deploy Patched API & Notify Affected Customers",
          desc: "Patch vulnerable endpoint, confirm zero anomalous egress for 24h, and publish clear protective guidance to users.",
          forensicTip: "Do not include raw leaked samples or internal architecture details in public notices."
        }
      ]
    },
    ransomware: {
      label: "Ransomware / Server Encryption",
      compliance: "Critical business continuity event: Isolate infected subnets immediately without powering down hosts to preserve RAM.",
      steps: [
        {
          id: "ran_1",
          phase: "Contain",
          window: "0–10 MIN",
          title: "Network-Isolate Infected Hosts (Keep Power ON)",
          desc: "Disable Wi-Fi, unplug Ethernet, or apply quarantine VLAN rules to block lateral SMB/RDP encryption spread.",
          forensicTip: "NEVER shut down or reboot infected machines—volatile RAM holds encryption artifacts."
        },
        {
          id: "ran_2",
          phase: "Contain",
          window: "10–25 MIN",
          title: "Disable Compromised Domain & Service Accounts",
          desc: "Suspend privileged Active Directory / IAM accounts exhibiting abnormal off-hour authentication spikes.",
          forensicTip: "Switch crisis coordination to out-of-band channels if corporate email is affected."
        },
        {
          id: "ran_3",
          phase: "Forensics",
          window: "30–60 MIN",
          title: "Acquire Volatile Memory Dump & Ransom Artifact Hashes",
          desc: "Capture RAM image and preserve ransom note text, encrypted file extension, and dropper binary SHA-256 hash.",
          forensicTip: "Never execute suspected ransomware binaries on clean analyst machines."
        },
        {
          id: "ran_4",
          phase: "Forensics",
          window: "60–120 MIN",
          title: "Verify Offline / Immutable Backup Integrity",
          desc: "Validate air-gapped backups inside an isolated recovery sandbox to confirm zero dormant backdoors.",
          forensicTip: "Connecting clean backups to an uncleaned network will encrypt backups as well."
        },
        {
          id: "ran_5",
          phase: "Escalate",
          window: "MANDATORY",
          title: "Engage External IR Team & Cyber Insurance Carrier",
          desc: "Escalate forensic indicators to incident response specialists and notify cyber insurer prior to external contact.",
          forensicTip: "Unauthorized remediation actions can invalidate cyber insurance claims."
        }
      ]
    },
    cloud_key: {
      label: "Compromised Cloud IAM / API Keys",
      compliance: "Cloud infrastructure exposure: Revoke keys, audit CloudTrail for shadow IAM users, and scrub Git history.",
      steps: [
        {
          id: "cld_1",
          phase: "Contain",
          window: "0–10 MIN",
          title: "Deactivate & Rotate Exposed Cloud IAM / API Keys",
          desc: "Immediately revoke leaked AWS/GCP/Azure access keys, database URIs, and CI/CD webhook tokens.",
          forensicTip: "Audit IAM immediately for newly created secondary users or backdoor roles."
        },
        {
          id: "cld_2",
          phase: "Contain",
          window: "15–30 MIN",
          title: "Inspect All Regions for Rogue Compute & Egress Rules",
          desc: "Check unused cloud regions for unauthorized EC2/GPU instances or altered security group ingress/egress.",
          forensicTip: "Snapshot rogue instances before termination to preserve attacker tooling."
        },
        {
          id: "cld_3",
          phase: "Forensics",
          window: "30–60 MIN",
          title: "Export CloudTrail / Audit Logs for Compromised Principal",
          desc: "Trace every API operation performed by the leaked key from initial reconnaissance to containment.",
          forensicTip: "Verify log bucket versioning and MFA-delete protections."
        },
        {
          id: "cld_4",
          phase: "Escalate",
          window: "MANDATORY",
          title: "Purge Secrets from Git History & Escalate Impact",
          desc: "Rewrite exposed repository commits, rotate downstream secrets, and notify affected stakeholders.",
          forensicTip: "A standard git commit does not erase leaked keys from commit history."
        }
      ]
    },
    phishing: {
      label: "Business Email / Phishing Takeover",
      compliance: "Identity compromise: Terminate OAuth tokens, inspect hidden mailbox forwarding rules, and freeze wire transfers.",
      steps: [
        {
          id: "phi_1",
          phase: "Contain",
          window: "0–15 MIN",
          title: "Revoke User Sessions, OAuth Tokens & Reset MFA",
          desc: "Force sign-out across all devices, reset credentials, and remove unauthorized third-party OAuth app grants.",
          forensicTip: "Check inbox rules immediately—attackers create silent auto-forwarding rules."
        },
        {
          id: "phi_2",
          phase: "Contain",
          window: "15–30 MIN",
          title: "Quarantine Phishing Message & Block Malicious Domain",
          desc: "Purge the lure email across all organization inboxes and block payload URLs at DNS/secure email gateway.",
          forensicTip: "Export original .eml file with full SMTP headers before purging."
        },
        {
          id: "phi_3",
          phase: "Forensics",
          window: "30–60 MIN",
          title: "Audit Drive / SharePoint Access & Sent Folder",
          desc: "Review files accessed during the compromise window and identify any internal/external recipients phished.",
          forensicTip: "Document every lateral email sent from the compromised mailbox."
        },
        {
          id: "phi_4",
          phase: "Escalate",
          window: "MANDATORY",
          title: "Issue Finance Wire-Freeze & Vendor Fraud Alert",
          desc: "Alert accounting and leadership to halt any bank-detail changes or invoice payments requested recently.",
          forensicTip: "Verify all payment instructions via direct phone call on pre-verified numbers."
        }
      ]
    }
  },
  drillEvents: [
    "ALERT [01]: Outbound spike of 14.8 GB detected from prod-db-cluster to suspicious IP 185.220.101.44!",
    "ALERT [02]: Service account 'etl_readonly' attempted privilege escalation on IAM role 'ProdAdmin'!",
    "ALERT [03]: Table 'customer_kyc_vault' queried 52,400 times in 75 seconds from foreign ASN!",
    "ALERT [04]: Threat Intel match: 185.220.101.44 linked to active credential-harvesting infrastructure!"
  ]
};