import { MasterVault } from '../types/vault';

export const SAMPLE_VAULT: MasterVault = {
  personal: {
    fullName: 'Alex Mercer',
    email: 'alex.mercer@email.com',
    phone: '+27 82 555 0149',
    location: 'Johannesburg, South Africa',
    linkedIn: 'linkedin.com/in/alexmercer',
    portfolio: 'alexmercer.dev',
    headline: 'Senior Platform & Cloud Infrastructure Engineer',
  },
  executiveSummary:
    'Platform engineering leader with 8 years building resilient, observable cloud infrastructure for high-growth SaaS organisations. Specialises in Kubernetes orchestration, CI/CD pipeline automation, and cross-functional developer experience initiatives. Consistent track record of reducing deployment failure rates, accelerating release velocity, and transforming reactive ops teams into proactive platform teams.',
  coreSkills: {
    technical: ['Kubernetes', 'Terraform', 'AWS', 'GCP', 'Docker', 'Python', 'Go', 'Bash'],
    tools: ['GitHub Actions', 'ArgoCD', 'Prometheus', 'Grafana', 'PagerDuty', 'Datadog', 'Vault', 'Helm'],
    methodologies: ['GitOps', 'Site Reliability Engineering', 'Infrastructure as Code', 'Agile', 'DevSecOps'],
    softSkills: ['Cross-functional leadership', 'Technical mentorship', 'Incident response', 'Executive communication'],
    certifications: [
      { name: 'Certified Kubernetes Administrator', issuer: 'CNCF', year: '2023' },
      { name: 'AWS Solutions Architect – Professional', issuer: 'Amazon Web Services', year: '2022' },
    ],
  },
  experience: [
    {
      id: 'exp_1',
      company: 'FinCore Technologies',
      role: 'Senior Platform Engineer',
      startDate: 'Jan 2022',
      endDate: 'Present',
      industry: 'Financial Technology',
      bullets: [
        {
          id: 'b_1_1',
          raw: 'Led migration of 40 microservices from EC2 to Kubernetes, cutting infrastructure costs significantly',
          xyzFormatted:
            'Achieved 38% infrastructure cost reduction across 40 microservices [X] as measured by monthly AWS billing cycles [Y] by architecting and executing a zero-downtime EC2-to-Kubernetes migration [Z]',
          metrics: ['38% cost reduction', '40 microservices', 'zero downtime'],
          skills: ['Kubernetes', 'AWS', 'Migration planning'],
        },
        {
          id: 'b_1_2',
          raw: 'Improved deployment pipeline reliability for the engineering team',
          xyzFormatted:
            'Reduced deployment failure rate from 14% to under 2% [X] as measured by CI/CD pipeline failure tracking over 6 months [Y] by rebuilding the GitHub Actions workflow with automated smoke tests and canary rollout gates [Z]',
          metrics: ['14% → 2% failure rate', '6-month measurement window'],
          skills: ['GitHub Actions', 'CI/CD', 'Testing'],
        },
        {
          id: 'b_1_3',
          raw: 'Built internal developer platform used by all engineering squads',
          xyzFormatted:
            'Reduced mean time to first deployment for new engineers from 3 days to 4 hours [X] as measured by onboarding surveys across 22 new hires [Y] by building a self-service internal developer platform with automated environment provisioning [Z]',
          metrics: ['3 days → 4 hours', '22 new hires'],
          skills: ['Developer experience', 'Platform engineering', 'Python'],
        },
      ],
    },
    {
      id: 'exp_2',
      company: 'Vantage Logistics',
      role: 'DevOps Engineer',
      startDate: 'Mar 2019',
      endDate: 'Dec 2021',
      industry: 'Supply Chain & Logistics',
      bullets: [
        {
          id: 'b_2_1',
          raw: 'Managed the monitoring and alerting infrastructure for production systems',
          xyzFormatted:
            'Decreased mean time to detect production incidents by 65% [X] as measured by PagerDuty incident logs over 12 months [Y] by redesigning the Prometheus/Grafana alerting stack with dynamic SLO-based thresholds [Z]',
          metrics: ['65% MTTD reduction', '12-month measurement period'],
          skills: ['Prometheus', 'Grafana', 'PagerDuty', 'SRE'],
        },
        {
          id: 'b_2_2',
          raw: 'Automated infrastructure provisioning using Terraform',
          xyzFormatted:
            'Eliminated 94% of manual infrastructure provisioning tasks [X] as measured by ops ticket volume before and after implementation [Y] by delivering a modular Terraform library covering 18 standardised environment patterns [Z]',
          metrics: ['94% task elimination', '18 environment patterns'],
          skills: ['Terraform', 'Infrastructure as Code', 'AWS'],
        },
      ],
    },
    {
      id: 'exp_3',
      company: 'Brightline Digital',
      role: 'Junior Cloud Engineer',
      startDate: 'Jun 2017',
      endDate: 'Feb 2019',
      industry: 'Digital Agency',
      bullets: [
        {
          id: 'b_3_1',
          raw: 'Supported AWS infrastructure for 12 client environments',
          xyzFormatted:
            'Maintained 99.8% uptime SLA across 12 concurrent client environments [X] as measured by CloudWatch availability reports [Y] by implementing automated backup rotation, multi-AZ failover, and monthly DR rehearsals [Z]',
          metrics: ['99.8% uptime', '12 client environments'],
          skills: ['AWS', 'CloudWatch', 'Disaster recovery'],
        },
      ],
    },
  ],
  education: [
    {
      institution: 'University of the Witwatersrand',
      qualification: 'BSc (Hons)',
      field: 'Computer Science',
      year: '2017',
      achievements: ['Dean\'s Merit List 2016', 'Final year project: Distributed consensus algorithms in Go'],
    },
  ],
  projects: [
    {
      id: 'proj_1',
      title: 'OpenShift to EKS Migration Framework',
      description:
        'Designed and documented a repeatable migration playbook for moving OpenShift workloads to Amazon EKS with zero service disruption.',
      outcomes: [
        'Framework adopted by 3 additional engineering teams within the organisation',
        'Reduced migration execution time from estimated 6 weeks to 11 days',
        'Open-sourced internally; contributed to company engineering blog',
      ],
      techStack: ['Kubernetes', 'EKS', 'Helm', 'ArgoCD', 'Terraform'],
      year: '2023',
    },
    {
      id: 'proj_2',
      title: 'Cost Anomaly Detection Pipeline',
      description:
        'Built a real-time cloud cost anomaly detection system using AWS Cost Explorer API and a custom Slack alerting layer.',
      outcomes: [
        'Identified $24,000 in unused Reserved Instance waste within first 30 days',
        'Reduced unplanned cloud spend variance from ±22% to ±4% month-over-month',
        'Presented at internal engineering all-hands as a cost governance case study',
      ],
      techStack: ['Python', 'AWS Lambda', 'Cost Explorer API', 'Slack API', 'DynamoDB'],
      year: '2022',
    },
  ],
  metaProfile: {
    targetRoles: ['Senior Platform Engineer', 'Staff SRE', 'Principal DevOps Engineer', 'Head of Platform'],
    targetIndustries: ['FinTech', 'SaaS', 'Enterprise Software', 'Cloud Services'],
    seniorityLevel: 'Senior',
    workPreference: 'Hybrid',
    noticePeriod: '1 month',
  },
};
