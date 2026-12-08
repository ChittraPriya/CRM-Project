import { collection, doc, getDocs, limit, query, serverTimestamp, where, writeBatch } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';

function daysOffset(offset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return d.toISOString().slice(0, 10);
}

/**
 * Seeds realistic clearly-labelled demo CRM & Marketing records once per workspace,
 * or resets demo records cleanly on explicit user action.
 */
export async function seedDemoDataForOrg(
  orgId: string,
  ownerId: string,
  ownerName: string,
  resetExisting = false
): Promise<void> {
  const collectionsToManage = [
    'leads',
    'contacts',
    'companies',
    'deals',
    'campaigns',
    'segments',
    'emailCampaigns',
    'emailTemplates',
    'contentPosts',
    'adCampaigns',
    'tasks',
    'activities',
    'integrations',
  ];

  try {
    if (resetExisting) {
      for (const colName of collectionsToManage) {
        const q = query(
          collection(db, 'organizations', orgId, colName),
          where('orgId', '==', orgId),
          limit(100)
        );
        const snap = await getDocs(q);
        const delBatch = writeBatch(db);
        let count = 0;
        snap.docs.forEach((d) => {
          if (d.data().isDemo === true) {
            delBatch.delete(d.ref);
            count++;
          }
        });
        if (count > 0) await delBatch.commit();
      }
    }

    const batch = writeBatch(db);

    // 10 Companies
    const companiesData = [
      { id: 'comp_01', name: 'Luminary Retail Group', industry: 'E-Commerce', website: 'https://luminaryretail.com', size: '201-500', address: 'New York, NY', revenueRange: '$25M–$50M' },
      { id: 'comp_02', name: 'Aether Cloud Systems', industry: 'B2B SaaS', website: 'https://aethercloud.io', size: '51-200', address: 'San Francisco, CA', revenueRange: '$10M–$25M' },
      { id: 'comp_03', name: 'Verve Cosmetics Co.', industry: 'Beauty & D2C', website: 'https://vervecosmetics.com', size: '201-500', address: 'Los Angeles, CA', revenueRange: '$50M–$100M' },
      { id: 'comp_04', name: 'Nordic BioHealth', industry: 'Healthcare Tech', website: 'https://nordicbio.eu', size: '501-1000', address: 'London, UK', revenueRange: '$100M+' },
      { id: 'comp_05', name: 'Kinetix Mobility', industry: 'Clean Mobility', website: 'https://kinetixev.com', size: '51-200', address: 'Austin, TX', revenueRange: '$10M–$25M' },
      { id: 'comp_06', name: 'Solstice Hospitality', industry: 'Travel & Leisure', website: 'https://solsticehotels.com', size: '1000+', address: 'Toronto, Canada', revenueRange: '$100M+' },
      { id: 'comp_07', name: 'FinPulse Analytics', industry: 'FinTech', website: 'https://finpulse.ai', size: '11-50', address: 'Chicago, IL', revenueRange: '$5M–$10M' },
      { id: 'comp_08', name: 'Bramble & Oak Home', industry: 'Home Goods', website: 'https://brambleoak.co', size: '51-200', address: 'Sydney, Australia', revenueRange: '$10M–$25M' },
      { id: 'comp_09', name: 'Helios Robotics', industry: 'Industrial Tech', website: 'https://heliosrobotics.de', size: '201-500', address: 'Berlin, Germany', revenueRange: '$25M–$50M' },
      { id: 'comp_10', name: 'Crescendo Media Labs', industry: 'Digital Media', website: 'https://crescendolabs.io', size: '11-50', address: 'Seattle, WA', revenueRange: '$1M–$5M' },
    ];
    companiesData.forEach((c) => {
      batch.set(doc(db, 'organizations', orgId, 'companies', c.id), {
        orgId,
        name: c.name,
        industry: c.industry,
        website: c.website,
        size: c.size,
        address: c.address,
        revenueRange: c.revenueRange,
        ownerId,
        ownerName,
        notes: 'Demo B2B customer account.',
        isDemo: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    // 20 Contacts
    const contactNames = [
      ['Elena Rostova', 'elena@luminaryretail.com', 'VP of Growth', 'New York, US', 'comp_01', 'Luminary Retail Group', 94, 48500],
      ['Marcus Vance', 'marcus@aethercloud.io', 'Head of Demand Gen', 'San Francisco, US', 'comp_02', 'Aether Cloud Systems', 88, 32000],
      ['Chloe Bennett', 'chloe@vervecosmetics.com', 'CMO', 'Los Angeles, US', 'comp_03', 'Verve Cosmetics Co.', 96, 61200],
      ['Henrik Lindqvist', 'henrik@nordicbio.eu', 'Digital Director', 'London, UK', 'comp_04', 'Nordic BioHealth', 81, 44000],
      ['Devon Patel', 'devon@kinetixev.com', 'Marketing Lead', 'Austin, US', 'comp_05', 'Kinetix Mobility', 75, 19500],
      ['Camille Laurent', 'camille@solsticehotels.com', 'VP Brand', 'Toronto, Canada', 'comp_06', 'Solstice Hospitality', 90, 54000],
      ['Liam O’Connor', 'liam@finpulse.ai', 'Growth PM', 'Chicago, US', 'comp_07', 'FinPulse Analytics', 68, 14800],
      ['Mia Gallagher', 'mia@brambleoak.co', 'E-Commerce Head', 'Sydney, Australia', 'comp_08', 'Bramble & Oak Home', 85, 29400],
      ['Lukas Weber', 'lukas@heliosrobotics.de', 'Commercial VP', 'Berlin, Germany', 'comp_09', 'Helios Robotics', 79, 36000],
      ['Nora Takahashi', 'nora@crescendolabs.io', 'Founder', 'Seattle, US', 'comp_10', 'Crescendo Media Labs', 72, 12600],
      ['Julian Brooks', 'julian@luminaryretail.com', 'Paid Media Lead', 'New York, US', 'comp_01', 'Luminary Retail Group', 84, 21000],
      ['Sophia Alverez', 'sophia@vervecosmetics.com', 'CRM Manager', 'Los Angeles, US', 'comp_03', 'Verve Cosmetics Co.', 91, 27800],
      ['Ethan Mercer', 'ethan@aethercloud.io', 'RevOps Lead', 'San Francisco, US', 'comp_02', 'Aether Cloud Systems', 87, 34500],
      ['Hannah Kim', 'hannah@finpulse.ai', 'Lifecycle Lead', 'Chicago, US', 'comp_07', 'FinPulse Analytics', 64, 9800],
      ['Oliver Grant', 'oliver@solsticehotels.com', 'Loyalty Director', 'Toronto, Canada', 'comp_06', 'Solstice Hospitality', 77, 25000],
      ['Aria Morales', 'aria@kinetixev.com', 'Field Marketing', 'Austin, US', 'comp_05', 'Kinetix Mobility', 58, 7200],
      ['Noah Lindholm', 'noah@nordicbio.eu', 'Product Marketing', 'London, UK', 'comp_04', 'Nordic BioHealth', 82, 18900],
      ['Zoe Campbell', 'zoe@brambleoak.co', 'Brand Strategist', 'Sydney, Australia', 'comp_08', 'Bramble & Oak Home', 61, 8400],
      ['Felix Bauer', 'felix@heliosrobotics.de', 'Demand Ops', 'Berlin, Germany', 'comp_09', 'Helios Robotics', 45, 5500],
      ['Grace Foster', 'grace@crescendolabs.io', 'Content Lead', 'Seattle, US', 'comp_10', 'Crescendo Media Labs', 53, 6100],
    ] as const;

    contactNames.forEach(([name, email, jobTitle, location, companyId, companyName, engagementScore, lifetimeValue], idx) => {
      const id = `cont_${String(idx + 1).padStart(2, '0')}`;
      batch.set(doc(db, 'organizations', orgId, 'contacts', id), {
        orgId,
        name,
        email,
        phone: `+1 (555) 204-${String(1000 + idx * 17).slice(0, 4)}`,
        companyId,
        companyName,
        jobTitle,
        location,
        ownerId,
        ownerName,
        tags: engagementScore > 85 ? ['VIP', 'Enterprise'] : ['Active'],
        engagementScore,
        lifetimeValue,
        notes: 'Demo contact profile.',
        isDemo: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    // 25 Leads
    const leadSources = ['Website', 'Social Media', 'Paid Ads', 'Referral', 'Email', 'Events', 'Manual Entry'] as const;
    const leadStatuses = ['New', 'Contacted', 'Qualified', 'Proposal Sent', 'Negotiation', 'Converted', 'Lost'] as const;
    const leadPriorities = ['Low', 'Medium', 'High', 'Urgent'] as const;
    const leadSeeds = [
      ['Ava Sterling', 'ava@luminaryretail.com', 'Luminary Retail Group', 'VP Marketing', 92, 24000],
      ['Lucas Thorne', 'lucas@aethercloud.io', 'Aether Cloud Systems', 'Director of Growth', 86, 18500],
      ['Isabella Cruz', 'isabella@vervecosmetics.com', 'Verve Cosmetics Co.', 'Head of Digital', 95, 32000],
      ['Mateo Silva', 'mateo@nordicbio.eu', 'Nordic BioHealth', 'Demand Lead', 78, 15000],
      ['Harper Jenkins', 'harper@kinetixev.com', 'Kinetix Mobility', 'Growth Ops', 81, 12500],
      ['Sebastian Cole', 'sebastian@solsticehotels.com', 'Solstice Hospitality', 'CMO', 89, 41000],
      ['Amara Okafor', 'amara@finpulse.ai', 'FinPulse Analytics', 'VP Sales', 74, 16000],
      ['Owen Pritchard', 'owen@brambleoak.co', 'Bramble & Oak Home', 'Retention Lead', 69, 9500],
      ['Clara Hoffmann', 'clara@heliosrobotics.de', 'Helios Robotics', 'Marketing Ops', 84, 22000],
      ['Leo Nakamoto', 'leo@crescendolabs.io', 'Crescendo Media Labs', 'Managing Partner', 63, 8200],
      ['Maya Lin', 'maya@luminaryretail.com', 'Luminary Retail Group', 'Brand Lead', 91, 19800],
      ['Gabriel Knight', 'gabriel@aethercloud.io', 'Aether Cloud Systems', 'Enterprise AE', 72, 14000],
      ['Sienna Ross', 'sienna@vervecosmetics.com', 'Verve Cosmetics Co.', 'Social Director', 88, 26500],
      ['Daniel Kim', 'daniel@finpulse.ai', 'FinPulse Analytics', 'Head of Product', 57, 7400],
      ['Audrey Dupont', 'audrey@solsticehotels.com', 'Solstice Hospitality', 'Digital Lead', 79, 21500],
      ['Caleb Foster', 'caleb@kinetixev.com', 'Kinetix Mobility', 'Partnerships', 66, 11200],
      ['Nadia Petrova', 'nadia@nordicbio.eu', 'Nordic BioHealth', 'Lifecycle Ops', 90, 28000],
      ['Theo Vance', 'theo@brambleoak.co', 'Bramble & Oak Home', 'Performance Lead', 75, 13400],
      ['Ruby Hayes', 'ruby@heliosrobotics.de', 'Helios Robotics', 'Channel Manager', 52, 6800],
      ['Julian Reed', 'julian.r@crescendolabs.io', 'Crescendo Media Labs', 'Strategist', 61, 9000],
      ['Freya Lind', 'freya@nordicbio.eu', 'Nordic BioHealth', 'Campaign Lead', 83, 17500],
      ['Mason Price', 'mason@luminaryretail.com', 'Luminary Retail Group', 'Email Lead', 77, 15200],
      ['Eleanor Shaw', 'eleanor@vervecosmetics.com', 'Verve Cosmetics Co.', 'Merchandising', 94, 34000],
      ['Victor Alvarez', 'victor@aethercloud.io', 'Aether Cloud Systems', 'SDR Manager', 68, 10800],
      ['Scarlett Ward', 'scarlett@solsticehotels.com', 'Solstice Hospitality', 'CRM Analyst', 85, 23000],
    ] as const;

    leadSeeds.forEach(([name, email, company, title, score, expectedRevenue], idx) => {
      const id = `lead_${String(idx + 1).padStart(2, '0')}`;
      batch.set(doc(db, 'organizations', orgId, 'leads', id), {
        orgId,
        name,
        email,
        phone: `+1 (555) 390-${String(2000 + idx * 13).slice(0, 4)}`,
        company,
        title,
        source: leadSources[idx % leadSources.length],
        status: leadStatuses[idx % leadStatuses.length],
        priority: leadPriorities[(idx + 1) % leadPriorities.length],
        score,
        expectedRevenue,
        ownerId,
        ownerName,
        lastContactedAt: daysOffset(-(idx % 12)),
        nextFollowUpAt: daysOffset((idx % 7) + 1),
        notes: 'Demo lead captured via multi-channel attribution.',
        isDemo: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    // 12 Deals
    const dealsSeed = [
      ['Luminary Enterprise Suite', 'comp_01', 'Luminary Retail Group', 'cont_01', 'Elena Rostova', 34500, 'Won', 100, 'Paid Search'],
      ['Verve Global Omnichannel', 'comp_03', 'Verve Cosmetics Co.', 'cont_03', 'Chloe Bennett', 42800, 'Won', 100, 'Email'],
      ['Aether Cloud Expansion', 'comp_02', 'Aether Cloud Systems', 'cont_02', 'Marcus Vance', 28400, 'Negotiation', 80, 'Website'],
      ['Solstice Loyalty Rollout', 'comp_06', 'Solstice Hospitality', 'cont_06', 'Camille Laurent', 47280, 'Won', 100, 'Referral'],
      ['Nordic BioHealth CRM', 'comp_04', 'Nordic BioHealth', 'cont_04', 'Henrik Lindqvist', 36000, 'Proposal', 65, 'LinkedIn Ads'],
      ['Kinetix Fleet Marketing', 'comp_05', 'Kinetix Mobility', 'cont_05', 'Devon Patel', 19500, 'Discovery', 45, 'Social Media'],
      ['FinPulse RevOps Pack', 'comp_07', 'FinPulse Analytics', 'cont_07', 'Liam O’Connor', 15800, 'Qualified', 35, 'Website'],
      ['Bramble & Oak D2C Sync', 'comp_08', 'Bramble & Oak Home', 'cont_08', 'Mia Gallagher', 24000, 'Negotiation', 75, 'Paid Ads'],
      ['Helios EMEA Expansion', 'comp_09', 'Helios Robotics', 'cont_09', 'Lukas Weber', 38500, 'Proposal', 60, 'Events'],
      ['Crescendo Creator Hub', 'comp_10', 'Crescendo Media Labs', 'cont_10', 'Nora Takahashi', 12400, 'New Opportunity', 20, 'Social Media'],
      ['Verve Holiday Retainer', 'comp_03', 'Verve Cosmetics Co.', 'cont_12', 'Sophia Alverez', 29000, 'Qualified', 40, 'Email'],
      ['FinPulse Legacy Migration', 'comp_07', 'FinPulse Analytics', 'cont_14', 'Hannah Kim', 11200, 'Lost', 0, 'Cold Outreach'],
    ] as const;

    dealsSeed.forEach(([name, companyId, companyName, contactId, contactName, value, stage, probability, source], idx) => {
      const id = `deal_${String(idx + 1).padStart(2, '0')}`;
      batch.set(doc(db, 'organizations', orgId, 'deals', id), {
        orgId,
        name,
        companyId,
        companyName,
        contactId,
        contactName,
        value,
        expectedCloseDate: daysOffset((idx + 1) * 5),
        ownerId,
        ownerName,
        stage,
        probability,
        source,
        notes: 'Demo sales pipeline opportunity.',
        isDemo: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    // 8 Campaigns (top 5 match the reference dashboard!)
    const campaignsSeed = [
      ['Spring Collection 2024', 'Discover what’s next', 'Paid Search', 'Paid Search', 'Active', 6500, 4389, 1240000, 148000, 18420, 1240, 24580],
      ['Brand Awareness Q2', 'Larger together', 'Social Media', 'Social Media', 'Active', 5500, 4468, 980400, 122000, 12580, 842, 18320],
      ['Email Re-Engagement', 'We miss you', 'Email', 'Email', 'Active', 2800, 2008, 420300, 68000, 8421, 620, 12450],
      ['Summer Sale', 'Limited time only', 'Display Ads', 'Display Ads', 'Paused', 4000, 2678, 760200, 94000, 9340, 510, 10180],
      ['Product Launch', 'Be the first to know', 'Product Launch', 'Paid Social', 'Active', 4200, 3045, 890600, 112000, 11230, 689, 14920],
      ['Enterprise Webinar Series', 'B2B Pipeline Accelerator', 'Content Marketing', 'Organic Search', 'Active', 3200, 2450, 510000, 74000, 7920, 495, 16200],
      ['Influencer Creator Collab', 'Creator-led product stories', 'Influencer Marketing', 'Social Media', 'Completed', 5000, 4120, 690000, 98000, 10840, 612, 15730],
      ['VIP Retention Perks', 'Q2 Loyalty Rewards', 'Email', 'Email', 'Scheduled', 2200, 1680, 310000, 45000, 5240, 380, 12200],
    ] as const;

    campaignsSeed.forEach(([name, subtitle, type, channel, status, budget, spend, impressions, reach, clicks, conversions, revenue], idx) => {
      const id = `camp_${String(idx + 1).padStart(2, '0')}`;
      batch.set(doc(db, 'organizations', orgId, 'campaigns', id), {
        orgId,
        name,
        subtitle,
        type,
        channel,
        status,
        objective: 'Drive qualified pipeline & attributed e-commerce/SaaS revenue.',
        targetAudience: 'High-intent decision makers & returning buyers',
        budget,
        spend,
        impressions,
        reach,
        clicks,
        conversions,
        revenue,
        startDate: daysOffset(-28 + idx),
        endDate: daysOffset(15 + idx * 2),
        ownerId,
        ownerName,
        isDemo: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    // 6 Audience Segments
    const segmentsSeed = [
      ['Recent Buyers (Last 30 Days)', 'Customers who completed a purchase in the past 30 days.', 'purchase_days <= 30', 'lastPurchaseDays', 'lte', '30', 3420, 'High'],
      ['Email Openers (Unconverted)', 'Leads who opened an email campaign but have not converted yet.', 'opened == true && converted == false', 'engagement', 'equals', 'opened_no_convert', 5810, 'Medium'],
      ['High Lifetime Value VIPs', 'Contacts with lifetime value exceeding $25,000.', 'lifetimeValue >= 25000', 'lifetimeValue', 'gte', '25000', 1240, 'High'],
      ['Inactive Subscribers (60d+)', 'Contacts with no clicks or opens in 60+ days.', 'inactiveDays >= 60', 'engagementLevel', 'equals', 'Inactive', 2980, 'Inactive'],
      ['North America Enterprise', 'Decision makers located in United States & Canada.', 'country in [US, CA]', 'location', 'contains', 'US', 8450, 'High'],
      ['Trial & Demo Requesters', 'Website visitors who submitted a product demo form.', 'source == Website', 'source', 'equals', 'Website', 2190, 'Medium'],
    ] as const;

    segmentsSeed.forEach(([name, description, criteriaSummary, filterField, filterOperator, filterValue, memberCount, engagementLevel], idx) => {
      const id = `seg_${String(idx + 1).padStart(2, '0')}`;
      batch.set(doc(db, 'organizations', orgId, 'segments', id), {
        orgId,
        name,
        description,
        criteriaSummary,
        filterField,
        filterOperator,
        filterValue,
        memberCount,
        engagementLevel,
        ownerId,
        isDemo: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    // 4 Email Campaigns + 6 Email Templates
    const emailCampaignsSeed = [
      ['Spring Collection VIP Drop', 'Early access to Spring 2024 favorites', 'seg_03', 'High Lifetime Value VIPs', 'Sent (Demo)', 18200, 17910, 290, 6120, 1340, 38],
      ['Re-Engagement Winback', 'We saved 20% just for you', 'seg_04', 'Inactive Subscribers (60d+)', 'Sent (Demo)', 15400, 15020, 380, 4710, 960, 62],
      ['April Product Newsletter', 'New AI analytics & attribution tools', 'seg_05', 'North America Enterprise', 'Sent (Demo)', 14600, 14410, 190, 4788, 978, 21],
      ['May Launch Teaser', 'Get ready for what comes next', 'seg_01', 'Recent Buyers (Last 30 Days)', 'Scheduled', 0, 0, 0, 0, 0, 0],
    ] as const;

    emailCampaignsSeed.forEach(([name, subject, segmentId, segmentName, status, sentCount, deliveredCount, bouncedCount, openedCount, clickedCount, unsubscribedCount], idx) => {
      const id = `em_${String(idx + 1).padStart(2, '0')}`;
      batch.set(doc(db, 'organizations', orgId, 'emailCampaigns', id), {
        orgId,
        name,
        subject,
        senderName: ownerName,
        senderEmail: 'marketing@nexacrm-demo.app',
        segmentId,
        segmentName,
        bodyHtml: `<p>Hello {{first_name}},</p><p>Discover how Nexa CRM helps your team scale campaigns and convert leads faster.</p>`,
        status,
        scheduledAt: daysOffset(idx === 3 ? 4 : -7 * (idx + 1)),
        sentCount,
        deliveredCount,
        bouncedCount,
        openedCount,
        clickedCount,
        unsubscribedCount,
        ownerId,
        isDemo: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    const templatesSeed = [
      ['Welcome Onboarding', 'Welcome', 'Welcome to Nexa — let’s launch your first campaign', 'Hi {{first_name}},\n\nWelcome aboard! Here is your quick-start checklist to connect your team and launch high-converting campaigns.'],
      ['Spring Promotional Offer', 'Promotional', 'Unlock 25% off Spring Growth Plans', 'Hi {{first_name}},\n\nFor a limited time, upgrade your marketing stack and unlock multi-channel attribution.'],
      ['Product Launch Announcement', 'Product Announcement', 'Introducing Nexa AI Revenue Intelligence', 'Hi {{first_name}},\n\nMeet our newest release: automated pipeline scoring and real-time ROAS forecasting.'],
      ['Monthly Growth Digest', 'Newsletter', 'Top marketing benchmarks for Q2', 'Hi {{first_name}},\n\nHere are the top conversion trends and channel insights from this month.'],
      ['Abandoned Checkout Nudge', 'Abandoned Cart', 'Complete your setup in 60 seconds', 'Hi {{first_name}},\n\nYou left items in your cart. Pick up right where you left off with priority onboarding.'],
      ['Customer Re-Engagement', 'Re-engagement', 'We miss you — see what’s new', 'Hi {{first_name}},\n\nIt has been a while! Explore our latest automation workflows tailored for your team.'],
    ] as const;

    templatesSeed.forEach(([name, category, subject, body], idx) => {
      const id = `tpl_${String(idx + 1).padStart(2, '0')}`;
      batch.set(doc(db, 'organizations', orgId, 'emailTemplates', id), {
        orgId,
        name,
        category,
        subject,
        body,
        ownerId,
        isDemo: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    // 6 Content Posts
    const contentSeed = [
      ['Spring Collection Lookbook Reel', 'Instagram', 'Fresh arrivals curated for spring growth. #Marketing #Brand', daysOffset(1), 'Scheduled'],
      ['60-Second ROAS Breakdown', 'TikTok', 'How we scaled ROAS to 4.8x across paid channels.', daysOffset(2), 'Approved'],
      ['B2B Attribution Playbook', 'LinkedIn', 'Why multi-touch attribution beats last-click every time.', daysOffset(3), 'Scheduled'],
      ['Product Launch Keynote Teaser', 'YouTube', 'Behind the scenes of our Q2 release.', daysOffset(5), 'In Review'],
      ['Weekly Marketing Thread', 'X', '5 metrics every growth lead checks every Monday morning.', daysOffset(-1), 'Published'],
      ['Visual Campaign Moodboard', 'Pinterest', 'Color palettes & typography driving 2024 brand recall.', daysOffset(7), 'Draft'],
    ] as const;

    contentSeed.forEach(([title, platform, caption, scheduledDate, status], idx) => {
      const id = `post_${String(idx + 1).padStart(2, '0')}`;
      batch.set(doc(db, 'organizations', orgId, 'contentPosts', id), {
        orgId,
        title,
        platform,
        caption,
        scheduledDate,
        status,
        ownerId,
        ownerName,
        isDemo: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    // 4 Ad Campaigns
    const adsSeed = [
      ['Search — Brand & High Intent', 'Google Ads', 'Core Keywords Q2', 9000, 290, 920000, 18420, 1240, 44200, 'Active'],
      ['Meta — Spring Carousel Retargeting', 'Meta Ads', 'Cart Abandoners 14d', 7500, 240, 1140000, 15800, 940, 36800, 'Active'],
      ['LinkedIn — Enterprise ABM', 'LinkedIn Ads', 'VP Marketing Persona', 6000, 195, 310000, 4920, 310, 28900, 'Active'],
      ['TikTok — Creator Spark Ads', 'TikTok Ads', 'Top Funnel Awareness', 4000, 120, 680000, 9100, 410, 14680, 'Paused'],
    ] as const;

    adsSeed.forEach(([name, channel, adGroup, budget, dailySpend, impressions, clicks, conversions, revenue, status], idx) => {
      const id = `ad_${String(idx + 1).padStart(2, '0')}`;
      batch.set(doc(db, 'organizations', orgId, 'adCampaigns', id), {
        orgId,
        name,
        channel,
        adGroup,
        budget,
        dailySpend,
        impressions,
        clicks,
        conversions,
        revenue,
        status,
        ownerId,
        isDemo: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    // 15 Tasks
    const taskPriorities = ['Urgent', 'High', 'Medium', 'Low'] as const;
    const taskStatuses = ['To Do', 'In Progress', 'Completed', 'Overdue'] as const;
    const tasksSeed = [
      ['Follow up with Elena Rostova on Q2 contract', 'Lead', 'lead_01', 'Ava Sterling'],
      ['Finalize Aether Cloud expansion proposal', 'Deal', 'deal_03', 'Aether Cloud Expansion'],
      ['Review Spring Collection paid search bids', 'Campaign', 'camp_01', 'Spring Collection 2024'],
      ['Prepare executive deck for Verve CMO call', 'Company', 'comp_03', 'Verve Cosmetics Co.'],
      ['Audit Email Re-Engagement bounce rates', 'Campaign', 'camp_03', 'Email Re-Engagement'],
      ['Schedule technical discovery with Nordic BioHealth', 'Deal', 'deal_05', 'Nordic BioHealth CRM'],
      ['Segment inactive subscribers for winback flow', 'General', '', 'Audience Ops'],
      ['Approve TikTok creator video assets', 'Campaign', 'camp_07', 'Influencer Creator Collab'],
      ['Send pricing addendum to Bramble & Oak', 'Deal', 'deal_08', 'Bramble & Oak D2C Sync'],
      ['Call Gabriel Knight regarding security review', 'Lead', 'lead_12', 'Gabriel Knight'],
      ['Update LinkedIn ABM audience exclusions', 'Campaign', 'camp_02', 'Brand Awareness Q2'],
      ['Log Q2 partnership meeting notes', 'Contact', 'cont_06', 'Camille Laurent'],
      ['Verify Summer Sale landing page UTM tags', 'Campaign', 'camp_04', 'Summer Sale'],
      ['Check overdue invoice reminder for FinPulse', 'Company', 'comp_07', 'FinPulse Analytics'],
      ['Draft May product launch announcement email', 'Campaign', 'camp_05', 'Product Launch'],
    ] as const;

    tasksSeed.forEach(([title, relatedType, relatedId, relatedName], idx) => {
      const id = `task_${String(idx + 1).padStart(2, '0')}`;
      const status = taskStatuses[idx % taskStatuses.length];
      batch.set(doc(db, 'organizations', orgId, 'tasks', id), {
        orgId,
        title,
        description: `Demo CRM workflow task linked to ${relatedName}.`,
        dueDate: daysOffset(status === 'Overdue' ? -2 : (idx % 10) + 1),
        priority: taskPriorities[idx % taskPriorities.length],
        status,
        relatedType,
        relatedId,
        relatedName,
        assigneeId: ownerId,
        assigneeName: ownerName,
        isDemo: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    // 10 Activities
    const activityTypes = ['Email', 'Call', 'Meeting', 'Note', 'Follow-up'] as const;
    const activitiesSeed = [
      ['Email', 'Sent Q2 ROI forecast deck', 'Lead', 'lead_01', 'Ava Sterling'],
      ['Call', 'Discovery call on attribution needs', 'Deal', 'deal_03', 'Aether Cloud Expansion'],
      ['Meeting', 'Executive kickoff with Verve CMO', 'Contact', 'cont_03', 'Chloe Bennett'],
      ['Note', 'Confirmed annual budget approval timeline', 'Company', 'comp_04', 'Nordic BioHealth'],
      ['Follow-up', 'Scheduled follow-up demo for RevOps team', 'Lead', 'lead_02', 'Lucas Thorne'],
      ['Email', 'Shared Spring Collection performance summary', 'Campaign', 'camp_01', 'Spring Collection 2024'],
      ['Call', 'Pricing negotiation sync', 'Deal', 'deal_08', 'Bramble & Oak D2C Sync'],
      ['Meeting', 'Product launch creative alignment', 'Campaign', 'camp_05', 'Product Launch'],
      ['Note', 'Customer requested custom webhook documentation', 'Contact', 'cont_02', 'Marcus Vance'],
      ['Follow-up', 'Check-in after webinar attendance', 'Lead', 'lead_06', 'Sebastian Cole'],
    ] as const;

    activitiesSeed.forEach(([type, subject, relatedType, relatedId, relatedName], idx) => {
      const id = `act_${String(idx + 1).padStart(2, '0')}`;
      batch.set(doc(db, 'organizations', orgId, 'activities', id), {
        orgId,
        type,
        subject,
        summary: `Logged ${type.toLowerCase()} interaction for ${relatedName} (demo record).`,
        relatedType,
        relatedId,
        relatedName,
        actorId: ownerId,
        actorName: ownerName,
        occurredAt: daysOffset(-idx),
        isDemo: true,
        createdAt: serverTimestamp(),
      });
    });

    // Integrations (Explicitly NOT connected until real OAuth/API integration is established)
    const providers = [
      'Google Analytics',
      'Google Ads',
      'Meta Ads',
      'LinkedIn',
      'Email Provider',
      'Calendar Provider',
      'Webhooks',
    ] as const;

    providers.forEach((provider, idx) => {
      const id = `int_${String(idx + 1).padStart(2, '0')}`;
      batch.set(doc(db, 'organizations', orgId, 'integrations', id), {
        orgId,
        provider,
        status: 'not_configured',
        accountLabel: '',
        webhookUrl: '',
        updatedBy: ownerId,
        updatedAt: serverTimestamp(),
      });
    });

    // Initial Notification
    batch.set(doc(db, 'organizations', orgId, 'notifications', 'notif_welcome'), {
      orgId,
      userId: ownerId,
      type: 'New Lead',
      title: 'Demo workspace initialized',
      message: 'Loaded 25 leads, 20 contacts, 10 companies, 12 deals, 8 campaigns, and 15 tasks.',
      read: false,
      link: '/leads',
      createdAt: serverTimestamp(),
    });

    // Mark org as seeded
    batch.update(doc(db, 'organizations', orgId), {
      demoSeeded: true,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `organizations/${orgId}/demoSeed`);
  }
}
