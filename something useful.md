Is **Autonomous EdTech & IT Sales Engine** ka core design aapke dono ready-made projects (**School Management System** aur **Smart Exam Platform**) ko UK, USA, aur Australia ke private institutes tak pohanchane, **6:00 PM – 10:00 PM PKT** ke hisaab se smart routing karne, aur payment confirm hote hi aapke inbox mein mukammal **Order Sheet** bhejne par mabni hai.

## **1\. End-to-End System Architecture (5 Core Modules)**

Aapke software mein 5 interconnected modules kaam karenge taake aaj aap **Schools** target karein aur kal kisi bhi doosri IT niche par switch kar sakein:

1. **Dynamic Campaign & Audience Input Panel (Admin UI)**  
   Dashboard par aap 4 inputs denge:  
   * **Target Audience:** Private Schools, Tuition Centers, Test-Prep Academies *(Kal ko aap yahan Clinics ya Real Estate bhi dal sakte hain)*  
   * **Active Products:** Smart Exam Platform \+ School Management System *(with features, demo URLs, & fixed pricing)*  
   * **My Working Window:** 18:00 – 22:00 PKT  
   * **Countries:** UK, USA, Australia  
2. **PKT Timezone & Geo-Routing Engine (Smart Scheduler)**  
   Backend cron job aapke **6:00 PM – 10:00 PM PKT** window ko live global school timings se sync karega:  
   * **6:00 PM – 8:00 PM PKT → UK Active:** UK mein dopehar 1:00–3:30 PM (admin/post-class hours) hote hain; AI UK schools ko outreach aur live replies bhejega.  
   * **7:00 PM – 9:00 PM PKT → USA East & Central Active:** New York, Florida, Texas, aur Chicago mein subah 8:30–11:00 AM ka morning admin slot hota hai.  
   * **9:00 PM – 10:00 PM PKT → USA West Coast Active:** California aur Washington ke schools khulte hi emails top-of-inbox jayengi.  
   * **4:00 AM – 7:00 AM PKT → Australia Auto-Queue (Background Mode):** Australia mein 6–10 PM PKT par raat hoti hai, isliye AI raat ko unki leads tayyar kar ke subah 4–7 AM PKT (Sydney/Melbourne ke 9 AM–12 PM) khud bhejega aur jo deals ya replies aayengi unhein shaam 6 baje aapke dashboard/email par pesh kar dega.  
3. **Lead Scraper & AI Product-Matcher**  
   * **Scraping:** Government schools ko skip kar ke Google Maps API (Outscraper) aur Apollo se sirf **Private Schools, Islamic/Weekend Schools, Montessori, 11+/GCSE Centres (UK), aur SAT/ACT Prep Academies (USA)** ka data aur Principal/Director ka email nikalega.  
   * **Website Audit & Matching:** AI har school ki website scan kar ke decide karega ke konsa project pitch karna hai:  
     * Agar institute **Test-Prep / Coaching / High School** hai jahan online mock tests portal nahi hai → **Smart Exam Platform** select hoga.  
     * Agar **Private / Montessori / Weekend School** hai jahan PDF admission form hai aur Parent/Student login gayab hai → **School Management System** select hoga.  
4. **AI Sales Closer (RAG Email Agent)**  
   * Outreach email ke sath aapke project ka **Live Interactive Demo Link** jayega (bina login ke 1-click preview).  
   * Client ke har reply (*"Can we import Word/PDF questions?"*, *"Is student data secure?"*, *"How much for 200 students?"*) ka jawab AI aapke uploaded **Product Knowledge Base** se dega aur har positive reply ke aakhir mein **Direct Order/Setup Link** dega.  
   * *High-Ticket Fallback:* Agar koi bada school (\$2,000+ custom ERP) call maange, to AI sirf aapke **6:00 PM – 10:00 PM PKT** slots wala Calendly link bhejega.  
5. **Checkout Portal & "Order-to-Email" Dispatcher**  
   Client jab AI ke diye gaye link par click karega, to uske samne ek clean **Order & Onboarding Page** khulega jahan wo package select karega, school ka naam/logo aur admin email dalega, aur card se payment karega. Payment hote hi webhook seedha aapke inbox mein **Order Deal Email** fire kar dega.

## **2\. Tech Stack, APIs & Pakistan-Friendly Payment Setup**

Pakistan mein baith kar bahar ke schools se USD, GBP, aur AUD mein automated payments lene aur software chalane ke liye ye sab se reliable stack hai:

| Component | Recommended Tool / Tech | Role & Est. Monthly Cost (MVP) |
| :---- | :---- | :---- |
| **Frontend & Checkout UI** | Next.js \+ Tailwind CSS | Admin panel \+ branded school checkout pages (\$0 – Vercel Free/Pro) |
| **Backend & Scheduler** | Python (FastAPI) \+ Redis / Celery | Scraping, AI routing, aur PKT timezone cron jobs ($7–$15 on Railway/Render) |
| **Database** | Supabase (PostgreSQL \+ pgvector) | Leads, conversations, orders, aur AI product docs ($0–$25/mo) |
| **School Lead Data** | Outscraper (Google Maps API) \+ Firecrawl | Schools ki websites, emails, aur site audit nikalne ke liye (\~$20–$40 usage) |
| **AI Models** | GPT-4o-mini *(Audit)* \+ Claude 3.5 Sonnet / GPT-4o *(Closing)* | Sasta website analysis \+ insano jesi natural B2B sales writing (\~$15–$30 usage) |
| **Email Infrastructure** | Smartlead.ai API *(Outreach)* \+ Resend *(Order Alerts)* | Cold emails ko spam se bachane aur aapko instant order mail bhejne ke liye (\~\$39/mo) |
| **Global Payment Gateway** | **Paddle** *ya* **Lemon Squeezy** | **Sab se ahem:** SaaS products ke liye UK/US/AU cards & Apple Pay accept karta hai, local VAT/Tax khud sambhalta hai, aur seedha **Pakistani Bank Account / Payoneer** mein payout deta hai (0 monthly fee, \~5% per order). |

## **3\. Zero-Call Offer Matrix & "Order Email" Format**

Bahar ke Principals bina School Board ki ijazat ke **\$200 se \$400** tak ki card payment khud approve kar sakte hain. Isliye AI ko Bari रकम maangne ke bajaye **Low-Friction Setup Pilots** pitch karne dein:

* **Offer 1 (Smart Exam Platform):** *\$199 White-Label Setup \+ \$59/month* (Includes school branding \+ first 5 PDF mock exams uploaded for them).  
* **Offer 2 (School Management System):** *\$299 Turnkey Portal Setup \+ \$99/month* (Includes domain setup \+ existing student/fee Excel sheet migration in 24 hours).

Jab koi school checkout complete karega, to aapke Gmail par exact is format mein **Automated Order Deal** aayegi:

**Subject:** \[NEW ORDER CONFIRMED\] \$299 Setup \+ \$99/mo — Oakridge Academy (UK)

* **Product Ordered:** School Management System (Turnkey Tier)  
* **Client / Institute:** Oakridge Academy, Manchester, UK  
* **Decision Maker:** Sarah Jenkins (Head of Operations — s.jenkins@oakridge.co.uk)  
* **Payment Status:** PAID (\$299.00 via Paddle — Subscription Active)  
* **Onboarding Inputs Collected:**  
  * Desired Subdomain: portal.oakridge.co.uk  
  * Student Count: \~180 Students  
  * Uploaded Files: \[Logo.png\], \[Students\_List\_2026.xlsx\]  
* **AI Conversation Summary:** Client asked for WhatsApp/Email fee reminders and CSV import; promised 24-hour live portal delivery.  
* **Action Required:** Click \[1-Click Provision Workspace\] *(ya 24 ghante mein account live kar ke credentials bhej dein)*.

## **4\. 8-Week Step-by-Step Build & Launch Roadmap**

1. **Week 1: Domains Warmup \+ Database Setup (Day-1 Priority)**  
   Main domain ko safe rakhne ke liye **3 secondary domains** khareedein (maslan get\[product\]ed.com) aur unpar 6 Google Workspace/Zoho mailboxes bana kar **Smartlead warmup** par laga dein — kyunke naye email accounts ko spam-free hone mein 14 se 21 din lagte hain. Sath hi PostgreSQL database mein campaigns, leads, conversations, aur orders ke tables setup karein.  
2. **Week 2: Paddle Checkout & Order-to-Email Pipeline**  
   Dono products (**Exam Platform** aur **SMS**) ke onboarding \+ checkout pages banayein, Paddle/Lemon Squeezy ka webhook jorein, aur test payment kar ke apne Gmail par upar dikhaya gaya **Order Confirmed Email** mangwa kar verify karein.  
3. **Week 3: School Scraper & Website Audit Worker**  
   Python worker likhein jo Outscraper API se UK/USA/AU ke private schools aur test-prep centers uthaye, unki website ka homepage scrape kare, aur GPT-4o-mini se JSON tag lagwaye: product\_fit: "EXAM" \| "SMS" \+ detected\_pain\_point.  
4. **Week 4: Public "Zero-Login" Demo Links**  
   Apne **School Management** aur **Smart Exam** projects mein ek read-only **Instant Demo Mode** banayein jahan Principal bina password dale 30 seconds mein Teacher, Student, aur Exam screens click kar ke dekh sake, aur screen ke top-right par **"Get This For Your School – \$199"** button laga ho.  
5. **Week 5: PKT Timezone Engine & Smartlead Integration**  
   FastAPI/Node mein timezone router likhein jo **6–8 PM PKT (UK)**, **7–10 PM PKT (USA)**, aur **4–7 AM PKT (Australia)** ki queues handle kare aur personalized emails Smartlead API ke zariye dispatch kare.  
6. **Week 6: AI Sales Closer & Guardrails**  
   Email reply webhook ko Claude 3.5 Sonnet / GPT-4o ke sath connect karein. System prompt mein hard-rules lagayein:  
   * AI kabhi khud price change ya custom discount create nahi karega (sirf pre-approved checkout links bhejega).  
   * UK GDPR, US CAN-SPAM, aur Australian Spam Act ke mutabiq har mail mein 1-click opt-out rakhega.  
7. **Week 7: Supervised Beta (6:00 PM – 10:00 PM Live Test)**  
   Rozana 150–180 schools ko outreach shuru karein, magar AI ko **"Draft Mode"** par rakhein. Shaam 6 se 10 baje jab replies aayein, to dekhein AI kesa jawab aur konsa checkout link chunta hai — 1 click se approve karein aur jahan zaroorat ho AI ke knowledge base ko sharp karein.  
8. **Week 8: Full Auto-Pilot & Tenant Automation**  
   Jab AI 95%+ replies sahi handle karne lage, to **Auto-Reply Mode** on kar dein. Is stage par Paddle webhook ko seedha apne SMS/Exam Platform ke database se connect kar dein taake payment aate hi school ka account khud create ho jaye aur aapko sirf confirmation mail aaye.

Development shuru karne ke liye sab se behtar pehla qadam iska **Database Schema \+ API Flow** aur **AI Closer ka System Prompt** likhna hai — kya aap chahte hain ke main iske exact database tables aur AI sales prompts ka technical structure bana doon?

