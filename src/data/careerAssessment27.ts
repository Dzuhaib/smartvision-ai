import {
  CareerAnswer27Entry,
  CareerQuestionDefinition27,
  CareerQuestionId27,
  CareerSubmitDefinition27,
  Language,
  StudentAnswers,
} from '../types/career';
import { deduplicateVoiceText } from '../utils/speechVoiceEngine';

export const CAREER_SUBMITS: CareerSubmitDefinition27[] = [
  {
    submitNumber: 1,
    submitCode: 'Submit 01',
    questionRange: 'Q01–Q04',
    title: {
      roman: 'Bunyadi Pehchan, Rooh Ki Taskeen Aur Asal Muharrik',
      en: 'Core Identity, Inner Fulfillment & Primary Driver',
    },
    subtitle: {
      roman: 'Taaruf, androoni fakhr, 5-saal khwab aur faislon ka pattern',
      en: 'Introduction, inner fulfillment, 5-year vision & decision pattern',
    },
    questions: [
      {
        id: 'Q02',
        number: 2,
        submitNumber: 1,
        kind: 'mcq_with_other',
        prompt: {
          roman:
            'Jab aap kisi kaam mein itnay magan ho jayein ke waqt guzarne ka ehsaas hi na rahe, to woh kaam kis noiyat ka hota hai?',
          en: 'When you become so deeply absorbed in a task that you lose all track of time, what kind of work is it usually?',
        },
        options: [
          {
            key: 'A',
            roman:
              'Kisi uljhay hue maslay ki teh tak pahunchna, tehqeeq (research) karna ya kisi cheez ko theek karna (Doctor / Engineer / Analyst)',
            en: 'Getting to the root of a complex problem, researching, or fixing something (Doctor / Engineer / Analyst)',
          },
          {
            key: 'B',
              roman:
              'Apne khayalat ko alfaaz, awaaz, design ya kisi hunar ke zariye bayan karna (Writer / Singer / Designer)',
            en: 'Expressing your ideas through words, voice, design, or creative craft (Writer / Singer / Designer)',
          },
          {
            key: 'C',
            roman:
              'Logon ko qail (convince) karna, kisi team ki qayadat karna ya koi nayi deal/plan banana (Lawyer / Sales / Entrepreneur)',
            en: 'Persuading people, leading a team, or structuring a new deal or plan (Lawyer / Sales / Entrepreneur)',
          },
          {
            key: 'D',
            roman:
              'Kisi insaan ki takleef kam karna, usay samajhna ya uski behtari ke liye kaam karna (Psychologist / Doctor / Educator)',
            en: "Relieving someone's pain, understanding them, or working for their betterment (Psychologist / Doctor / Educator)",
          },
          {
            key: 'E',
            isOther: true,
            roman:
              'Other: (Agar aapki kaifiyat is se mukhtalif hai to yahan khud likhein)',
            en: 'Other: (If your experience is different, write it here)',
          },
        ],
      },
      {
        id: 'Q03',
        number: 3,
        submitNumber: 1,
        kind: 'voice_text',
        prompt: {
          roman:
            'Agar agle 5 saal aap par kisi maali majboori ya logon ke taano ka koi dabao na ho, to aap kis mahaul mein aur kis tarah ka kaam karte hue khud ko dekhte hain? Woh kaunsa khwab hai jo aapke andar abhi tak zinda hai?',
          en: "If you had zero financial pressure or fear of people's judgment for the next 5 years, what environment and type of work would you see yourself doing? What dream is still alive inside you?",
        },
        placeholder: {
          roman: 'Apna 5-saal ka khwab aur pasandida mahaul likhein ya Mic se bolein...',
          en: 'Write your 5-year vision & dream environment or tap the Mic...',
        },
      },
      {
        id: 'Q04',
        number: 4,
        submitNumber: 1,
        kind: 'mcq_with_other',
        prompt: {
          roman:
            'Zindagi ke baray faislon mein aapke dil aur dimagh ka asal pattern kya hai?',
          en: 'When making major life decisions, what is the real pattern of your heart and mind?',
        },
        options: [
          {
            key: 'A',
            roman:
              'Main apni andaruni awaaz aur tehqeeq par faisla karta/karti hoon, phir ghar walon ko aetamad mein leta/leti hoon',
            en: 'I decide based on my inner voice and research first, then take my family into confidence',
          },
          {
            key: 'B',
            roman:
              'Mere liye khandan ki khushi aur unka mashwara sab se pehle hota hai, main unki marzi mein raasta talash karta/karti hoon',
            en: "My family's happiness and advice come first; I look for my path within their wishes",
          },
          {
            key: 'C',
            roman:
              'Mere andar baray khwab hain lekin nakami ya muashray ke dar se main aksar qadam rok leta/leti hoon',
            en: 'I have big dreams inside me, but fear of failure or society often holds me back',
          },
          {
            key: 'OTHER',
            isOther: true,
            roman: 'Other: (Apna asli ehsaas yahan likhein)',
            en: 'Other: (Write your honest feeling here)',
          },
        ],
      },
    ],
  },
  {
    submitNumber: 2,
    submitCode: 'Submit 02',
    questionRange: 'Q05–Q08',
    title: {
      roman: 'Zehni Sakht Aur Seekhne Ka DNA',
      en: 'Mental Wiring & Learning DNA',
    },
    subtitle: {
      roman: 'Seekhne ka tareeqa, masail par nazar, kaam ki sakht aur khud-sikhayi',
      en: 'Learning DNA, crisis response, work structure & self-taught proof',
    },
    questions: [
      {
        id: 'Q05',
        number: 5,
        submitNumber: 2,
        kind: 'mcq_with_other',
        prompt: {
          roman:
            'Jab aapke saamne koi bilkul nayi aur mushkil cheez aati hai, to aapka dimagh usay sab se pehle kaise pakarta hai?',
          en: 'When you encounter something completely new and challenging, how does your mind grasp it first?',
        },
        options: [
          {
            key: 'A',
            roman:
              'Main uski mukammal tasveer aur nateeja (Big Picture) dekhta/dekhti hoon ke is se kya ban sakta hai',
            en: 'I look at the complete picture and end outcome (Big Picture) of what it can become',
          },
          {
            key: 'B',
            roman:
              'Main uski barikiyon, usoolon aur step-by-step logic ko samajhne ki koshish karta/karti hoon',
            en: 'I try to understand its fine details, rules, and step-by-step logic',
          },
          {
            key: 'C',
            roman:
              'Main kitaab ya lecture ke bajaye khud haath se kar ke (Practical trial) sab se jaldi seekhta/seekhti hoon',
            en: 'Instead of books or lectures, I learn fastest by doing it hands-on (Practical trial)',
          },
          {
            key: 'OTHER',
            isOther: true,
            roman: 'Other: (Aapka seekhne ka apna andaaz kya hai?)',
            en: 'Other: (What is your personal learning style?)',
          },
        ],
      },
      {
        id: 'Q06',
        number: 6,
        submitNumber: 2,
        kind: 'mcq_with_other',
        prompt: {
          roman:
            'Farz karein ek shehar mein kisi waba ya baray maslay ki wajah se log pareshan hain—aapka qudrati dimagh sab se pehle kis taraf jayega?',
          en: 'Imagine people in a city are distressed due to an outbreak or major crisis—where does your natural mind go first?',
        },
        options: [
          {
            key: 'A',
            roman:
              'Is maslay ki asal wajah (root cause) aur ilaj ya hal dhoondne ki taraf',
            en: 'Toward finding the root cause of the problem and discovering a cure or technical solution',
          },
          {
            key: 'B',
            roman:
              "Logon ki awaaz ban'ne, unka haq dilwane ya unhein mutahid karne ki taraf",
            en: 'Toward becoming the voice of the people, fighting for their rights, or uniting them',
          },
          {
            key: 'C',
            roman:
              'Ek aisa nizam (system) ya karobari hal banane ki taraf jis se logon ko sahulat mile',
            en: 'Toward building an organized system or business solution that brings convenience to people',
          },
          {
            key: 'D',
            roman:
              'Logon ke jazbaat aur kahani ko likh kar ya suna kar unhein hosla dene ki taraf',
            en: "Toward writing or sharing people's stories and emotions to give them hope and strength",
          },
          {
            key: 'E',
            isOther: true,
            roman: 'Other: (Aapka pehla rad-e-amal kya hoga?)',
            en: 'Other: (What would your first reaction be?)',
          },
        ],
      },
      {
        id: 'Q07',
        number: 7,
        submitNumber: 2,
        kind: 'mcq_with_other',
        prompt: {
          roman:
            'Kaam karne ke tareeqay mein aapki rooh kis cheez se ghabrati hai aur kis se khilti hai?',
          en: 'In how you work, what suffocates your spirit versus what makes it thrive?',
        },
        options: [
          {
            key: 'A',
            roman:
              'Mujhe wazeh usool, fixed routine aur step-by-step system mein kaam karna sukoon deta hai',
            en: 'Clear rules, a fixed routine, and a step-by-step system give me peace of mind',
          },
          {
            key: 'B',
            roman:
              'Mujhe azaadi chahiye—jahan naye tajurbay aur apni marzi ke tareeqay aazmane ka mauqa ho',
            en: 'I need freedom—where there is room for new experiments and trying my own methods',
          },
          {
            key: 'C',
            roman:
              'Mujhe logon ke darmiyan reh kar baat-cheet aur mashwaray se kaam karna energy deta hai',
            en: 'Being around people, communicating, and collaborating gives me energy',
          },
          {
            key: 'OTHER',
            isOther: true,
            roman: 'Other: (Apni pasand yahan likhein)',
            en: 'Other: (Write your preference here)',
          },
        ],
      },
      {
        id: 'Q08',
        number: 8,
        submitNumber: 2,
        kind: 'voice_text',
        prompt: {
          roman:
            'Apni zindagi ka koi ek aisa waqia batayein jab aapne baghair kisi ki madad ke khud se koi hunar seekha ho ya kisi mushkil maslay ka hal nikala ho—aapne woh kaise kiya tha?',
          en: "Share one incident from your life when you taught yourself a skill or solved a tough problem without anyone's help—how did you pull it off?",
        },
        placeholder: {
          roman: 'Apna khud-sikhayi wala waqia likhein ya Mic se batayein...',
          en: 'Share your self-taught problem-solving story or tap the Mic...',
        },
      },
    ],
  },
  {
    submitNumber: 3,
    submitCode: 'Submit 03',
    questionRange: 'Q09–Q12',
    title: {
      roman: 'Fitri Rujhan Aur Rooh Ki Gehrai',
      en: 'Natural Inclination & Depth of Spirit',
    },
    subtitle: {
      roman: 'Izhar ka zariya, salahiyat ka mahaul, roohani kirdar aur be-thakan shauq',
      en: 'Natural medium, optimal environment, soul archetype & energizing work',
    },
    questions: [
      {
        id: 'Q09',
        number: 9,
        submitNumber: 3,
        kind: 'mcq_with_other',
        prompt: {
          roman:
            'Agar aapko kisi mushkil baat ko samjhana ho ya logon ke dilon par asar dalna ho, to kaunsa zariya aapke liye sab se qudrati hai?',
          en: "If you need to explain a complex idea or move people's hearts, which medium feels most natural to you?",
        },
        options: [
          {
            key: 'A',
            roman: 'Tehreer, shayari ya kahani likh kar (Writer / Content Creator)',
            en: 'Through writing, poetry, or storytelling (Writer / Content Creator)',
          },
          {
            key: 'B',
            roman:
              'Zubani dalail, taqreer ya aamne-saamne guftagu se (Lawyer / Sales / Speaker)',
            en: 'Through spoken arguments, speeches, or face-to-face conversation (Lawyer / Sales / Speaker)',
          },
          {
            key: 'C',
            roman:
              'Awaaz, music, design ya kisi visual art ke zariye (Singer / Designer / Artist)',
            en: 'Through voice, music, design, or visual art (Singer / Designer / Artist)',
          },
          {
            key: 'D',
            roman:
              'Data, numbers, technology ya logical model dikha kar (IT / Engineer / Analyst)',
            en: 'By showing data, numbers, technology, or a logical model (IT / Engineer / Analyst)',
          },
          {
            key: 'E',
            isOther: true,
            roman: 'Other: (Apna qudrati andaaz khud likhein)',
            en: 'Other: (Write your natural style here)',
          },
        ],
      },
      {
        id: 'Q10',
        number: 10,
        submitNumber: 3,
        kind: 'mcq_with_other',
        prompt: {
          roman:
            'Kis mahaul mein kaam karte hue aapko lagta hai ke aap apni asal salahiyat istemal kar rahe hain?',
          en: 'In what kind of environment do you feel you are truly using your real potential?',
        },
        options: [
          {
            key: 'A',
            roman:
              'Jahan insanon ki madad, ilaaj, tarbiyat ya unke masail hal karne ka kaam ho (Doctor / Psychologist / Teacher)',
            en: "Where the work involves helping, healing, mentoring, or solving people's personal problems (Doctor / Psychologist / Teacher)",
          },
          {
            key: 'B',
            roman:
              'Jahan software, machines, coding ya kisi technical cheez ko banana aur theek karna ho (Tech / Engineering)',
            en: 'Where the work involves building or fixing software, machines, coding, or technical systems (Tech / Engineering)',
          },
          {
            key: 'C',
            roman:
              'Jahan naye ideas, karobar ya team ko lead karne ka challenge ho (Entrepreneur / Manager)',
            en: 'Where there is the challenge of launching new ideas, businesses, or leading a team (Entrepreneur / Manager)',
          },
          {
            key: 'OTHER',
            isOther: true,
            roman: 'Other: (Apni pasandida jagah khud likhein)',
            en: 'Other: (Describe your ideal environment here)',
          },
        ],
      },
      {
        id: 'Q11',
        number: 11,
        submitNumber: 3,
        kind: 'visual_choice_with_other',
        prompt: {
          roman:
            'Farz karein aapke paas mukammal azaadi aur wasail hain—in 3 tasveeron/kirdaron mein se aapki rooh kis mein sab se zyada khush rahegi?',
          en: 'Imagine you have complete freedom and resources—which of these 3 archetypes would make your soul happiest?',
        },
        options: [
          {
            key: 'A',
            imageSrc: '/images/q1-a.jpg',
            roman:
              'The Healer & Researcher: Jo khamoshi se kisi baray maslay ya bimari ka hal dhoondta hai',
            en: 'The Healer & Researcher: Quietly discovering the cure or solution to a major problem or illness',
          },
          {
            key: 'B',
            imageSrc: '/images/q1-b.jpg',
            roman:
              'The Creator & Performer: Jo apne fun, awaaz ya alfaaz se duniya ko mutasir karta hai',
            en: 'The Creator & Performer: Inspiring the world through art, voice, design, or powerful words',
          },
          {
            key: 'C',
            imageSrc: '/images/q1-c.jpg',
            roman:
              'The Builder & Commander: Jo ek naya karobar, nizam ya team khari kar ke aagay barhta hai',
            en: 'The Builder & Commander: Building a new business, system, or team and leading from the front',
          },
          {
            key: 'OTHER',
            isOther: true,
            roman: 'Other: (Apna kirdar khud bayan karein)',
            en: 'Other: (Describe your own archetype here)',
          },
        ],
      },
      {
        id: 'Q12',
        number: 12,
        submitNumber: 3,
        kind: 'voice_text',
        prompt: {
          roman:
            'Aisa kaunsa kaam hai jo agar aap se rozana baghair paison ke bhi karwaya jaye, to aap thakawat ke bajaye andar se khushi aur taazgi mehsoos karenge—aur kyun?',
          en: 'What is one activity that, even if you did it daily without getting paid, would leave you feeling energized and joyful rather than tired—and why?',
        },
        placeholder: {
          roman: 'Apna be-thakan pasandida kaam aur wajah likhein ya Mic se bolein...',
          en: 'Write the energizing activity & why, or tap the Mic...',
        },
      },
    ],
  },
  {
    submitNumber: 4,
    submitCode: 'Submit 04',
    questionRange: 'Q13–Q16',
    title: {
      roman: 'Shakhsiyat, Discipline Aur Dabao Ka Rad-e-Amal',
      en: 'Personality, Discipline & Pressure Response',
    },
    subtitle: {
      roman: '2-haftay ki aadat, achanak rukawat, tanqeed aur mushkil waqt ka sabr',
      en: '2-week consistency, crisis reaction, criticism handling & grit',
    },
    questions: [
      {
        id: 'Q13',
        number: 13,
        submitNumber: 4,
        kind: 'mcq_with_other',
        prompt: {
          roman:
            'Jab aap koi naya kaam ya course shuru karte hain, to 2 haftay baad aapki asal aadat kya hoti hai?',
          en: 'When you start a new project or course, what is your real habit after two weeks?',
        },
        options: [
          {
            key: 'A',
            roman:
              'Main apna banaya hua schedule har haal mein poora karta/karti hoon, chahe mood ho ya na ho',
            en: 'I stick to my schedule no matter what, whether I feel in the mood or not',
          },
          {
            key: 'B',
            roman:
              'Shuru mein josh hota hai, lekin agar foran result ya naya excitement na mile to dil uchat ho jata hai',
            en: 'I start with high excitement, but if immediate results or novelty fade, I lose interest',
          },
          {
            key: 'C',
            roman:
              'Jab tak koi deadline ya kisi ki nigrani (accountability) na ho, kaam talta rehta hai',
            en: 'Unless there is a strict deadline or external accountability, I tend to procrastinate',
          },
          {
            key: 'OTHER',
            isOther: true,
            roman: 'Other: (Apni asli aadat yahan likhein)',
            en: 'Other: (Write your honest habit here)',
          },
        ],
      },
      {
        id: 'Q14',
        number: 14,
        submitNumber: 4,
        kind: 'mcq_with_other',
        prompt: {
          roman:
            'Farz karein kisi ahem kaam ya imtihan mein achanak sab kuch plan ke khilaf ho jaye—aapka pehla rad-e-amal kya hota hai?',
          en: 'Suppose in an important project or exam, everything suddenly goes against plan—what is your immediate reaction?',
        },
        options: [
          {
            key: 'A',
            roman:
              'Thanday dimagh se ghalti pakarta/pakarti hoon aur naya plan bana kar foran action leta/leti hoon',
            en: 'I spot the mistake calmly, create a new plan, and take immediate action',
          },
          {
            key: 'B',
            roman:
              'Pehle thora stress hota hai, lekin kisi qareebi shakhs se mashwara kar ke sambhal jata/jati hoon',
            en: 'I feel stressed at first, but after consulting someone close, I regain balance',
          },
          {
            key: 'C',
            roman:
              'Dil toot sa jata hai aur main kuch arsay ke liye us kaam se peechay hat jata/jati hoon',
            en: 'I feel disheartened and step back from that work for a while',
          },
          {
            key: 'OTHER',
            isOther: true,
            roman: 'Other: (Aap is halat mein kya karte hain?)',
            en: 'Other: (What do you do in this situation?)',
          },
        ],
      },
      {
        id: 'Q15',
        number: 15,
        submitNumber: 4,
        kind: 'mcq_with_other',
        prompt: {
          roman:
            'Agar koi client ya shakhs aapke kaam par sakht tanqeed kare ya aapki baat rad kar de, to aap kya karte hain?',
          en: 'If a client or person harshly criticizes your work or rejects your idea, how do you respond?',
        },
        options: [
          {
            key: 'A',
            roman:
              'Main uski wajah samajh kar apni baat ko behtar tareeqay se dobara pesh karta/karti hoon',
            en: 'I understand their objection and re-present my point in a stronger, smarter way',
          },
          {
            key: 'B',
            roman:
              'Main us tanqeed ko seekhne ka mauqa samajh kar apne kaam ki quality mazeed behtar banata/banati hoon',
            en: 'I treat the criticism as feedback to upgrade the quality of my work',
          },
          {
            key: 'C',
            roman:
              'Mujhe is se gehri takleef hoti hai aur main behes ke bajaye khamosh ho jata/jati hoon',
            en: 'It hurts deeply, and instead of arguing, I go quiet and withdraw',
          },
          {
            key: 'OTHER',
            isOther: true,
            roman: 'Other: (Apna rad-e-amal likhein)',
            en: 'Other: (Write your reaction here)',
          },
        ],
      },
      {
        id: 'Q16',
        number: 16,
        submitNumber: 4,
        kind: 'voice_text',
        prompt: {
          roman:
            'Apni zindagi ka koi aisa waqt batayein jab aap par sakht zehni ya maali dabao tha, phir bhi aapne haar nahi maani—us waqt kis cheez ne aapko khara rakha tha?',
          en: 'Share a time in your life when you were under intense mental or financial pressure yet refused to give up—what kept you standing?',
        },
        placeholder: {
          roman: 'Mushkil waqt aur apni himmat ki wajah likhein ya Mic se bolein...',
          en: 'Share what kept you standing under pressure or tap the Mic...',
        },
      },
    ],
  },
  {
    submitNumber: 5,
    submitCode: 'Submit 05',
    questionRange: 'Q17–Q20',
    title: {
      roman: 'Amli Maharat Aur Masla Hal Karne Ki Salahiyat',
      en: 'Practical Skill & Problem-Solving Ability',
    },
    subtitle: {
      roman: 'Naya task, naraz client dealing, qudrati amli taqat aur real-world kaam',
      en: 'New task approach, upset client handling, visual skill & real execution',
    },
    questions: [
      {
        id: 'Q17',
        number: 17,
        submitNumber: 5,
        kind: 'mcq_with_other',
        prompt: {
          roman:
            'Farz karein aapko ek aisa naya task ya project diya gaya hai jo aapne pehle kabhi nahi kiya—aapka pehla qadam kya hoga?',
          en: 'Imagine you are given a brand-new task or project you have never done before—what is your very first step?',
        },
        options: [
          {
            key: 'A',
            roman:
              'Internet, books ya research ke zariye uski mukammal maloomat jama kar ke step-by-step plan banaunga/banaungi',
            en: 'Gather complete research via internet or books and build a step-by-step plan first',
          },
          {
            key: 'B',
            roman:
              'Kisi tajurbakar ustad, mentor ya dost se mashwara le kar unke tajarbay se seekhunga/seekhungi',
            en: 'Consult an experienced teacher, mentor, or friend to learn from their experience',
          },
          {
            key: 'C',
            roman:
              'Foran practical shuru kar dunga/dungi aur ghaltiyan kar ke khud hi raasta nikal lunga/lungi',
            en: 'Jump straight into hands-on trial, make mistakes, and figure it out practically',
          },
          {
            key: 'OTHER',
            isOther: true,
            roman: 'Other: (Apna tareeqa khud likhein)',
            en: 'Other: (Write your own approach here)',
          },
        ],
      },
      {
        id: 'Q18',
        number: 18,
        submitNumber: 5,
        kind: 'mcq_with_other',
        prompt: {
          roman:
            'Agar koi client ya shakhs naraz ho kar kahe ke "Mujhe aapke kaam ya mashwaray se woh nateeja nahi mila jo chahiye tha"—to aapka pehla rad-e-amal kya hoga?',
          en: 'If an upset client says, "Your work or advice did not give me the result I wanted"—what is your first reaction?',
        },
        options: [
          {
            key: 'A',
            roman:
              'Thanday dimagh se uski poori baat sununga/sunungi taake maslay ki asal jarr (root cause) samajh sakoon (Counselor / Doctor / Support)',
            en: 'Listen calmly to their full concern to uncover the root cause of the issue (Counselor / Doctor / Support)',
          },
          {
            key: 'B',
            roman:
              'Logic aur saboot ke saath wazahat dunga/dungi ke mera tareeqa usoolan kyun durust tha (Lawyer / Analyst / Manager)',
            en: 'Explain with clear logic and evidence why my method was principled and sound (Lawyer / Analyst / Manager)',
          },
          {
            key: 'C',
            roman:
              'Foran ek naya aur behtar hal (alternative) pesh kar ke uska aetamad jeetne ki koshish karunga/karungi (Sales / Entrepreneur / Creator)',
            en: 'Immediately propose a fresh, better alternative to win back their trust (Sales / Entrepreneur / Creator)',
          },
          {
            key: 'OTHER',
            isOther: true,
            roman: 'Other: (Aap is halat mein kya karenge?)',
            en: 'Other: (What would you do in this situation?)',
          },
        ],
      },
      {
        id: 'Q19',
        number: 19,
        submitNumber: 5,
        kind: 'visual_choice_with_other',
        prompt: {
          roman:
            'In 3 amli maharaton (skills) mein se woh kaunsa kaam hai jo aap baqi logon ke muqablay mein zyada aasani se kar sakte hain?',
          en: 'Among these 3 practical abilities, which one comes much more naturally to you than to most people?',
        },
        options: [
          {
            key: 'A',
            imageSrc: '/images/s6-q4-a.jpg',
            roman:
              'Alfazon aur Awaaz ka Asar: Likhnay, bolnay, samjhanay ya logon ko qail karne ka hunar',
            en: 'Power of Words & Voice: Writing, speaking, explaining, or persuading people',
          },
          {
            key: 'B',
            imageSrc: '/images/s6-q4-b.jpg',
            roman:
              'Logic aur Tech ka Dimagh: Computer, data, design ya kisi technical system ko samajhne aur chalane ka hunar',
            en: 'Logic & Tech Mind: Understanding and operating computers, data, design, or technical systems',
          },
          {
            key: 'C',
            imageSrc: '/images/s6-q4-c.jpg',
            roman:
              'Intizam aur Karobari Soch: Logon ko jorne, cheezon ko manage karne ya koi cheez bechne ka hunar',
            en: 'Management & Business Sense: Connecting people, organizing operations, or selling products/ideas',
          },
          {
            key: 'OTHER',
            isOther: true,
            roman: 'Other: (Apni sab se bari amli taqat likhein)',
            en: 'Other: (Write your strongest practical skill here)',
          },
        ],
      },
      {
        id: 'Q20',
        number: 20,
        submitNumber: 5,
        kind: 'voice_text',
        prompt: {
          roman:
            'Apni zindagi mein ab tak aapne kaunsa amli (practical) kaam khud kiya hai—chahe woh kisi event ko manage karna ho, koi cheez bechna, kisi ko parhana, ya koi hunar aazmana—aur us tajarbay se aapne apne bare mein kya seekha?',
          en: 'What practical, real-world task have you accomplished on your own so far—whether managing an event, selling something, teaching someone, or testing a skill—and what did it teach you about yourself?',
        },
        placeholder: {
          roman: 'Apna practical kaam aur uska sabaq likhein ya Mic se bolein...',
          en: 'Write your practical experience & lesson learned or tap the Mic...',
        },
      },
    ],
  },
  {
    submitNumber: 6,
    submitCode: 'Submit 06',
    questionRange: 'Q21–Q24',
    title: {
      roman: 'Maali Haqeeqat, Wasail Aur Kamane Ki Timeline',
      en: 'Financial Reality, Resources & Earning Timeline',
    },
    subtitle: {
      roman: 'Kamai ki zaroorat, sarmaya faisla, rozana waqt aur digital wasail',
      en: 'Earning urgency, capital preference, daily focus & hardware readiness',
    },
    questions: [
      {
        id: 'Q21',
        number: 21,
        submitNumber: 6,
        kind: 'mcq_with_other',
        prompt: {
          roman:
            'Aapki maujooda maali soorat-e-haal aur kamai shuru karne ki zaroorat kis darjay par hai?',
          en: 'What is your current financial situation and urgency to start earning?',
        },
        options: [
          {
            key: 'A',
            roman:
              'Mujhe agle 1 se 3 maah ke andar foran kamai shuru karni hai taake ghar ya apne ikhrajat utha sakoon',
            en: 'I must start earning immediately within 1 to 3 months to support myself or my household',
          },
          {
            key: 'B',
            roman:
              'Mere paas 6 se 12 maah ka waqt hai—main ek mazboot aur high-income hunar seekhne par waqt laga sakta/sakti hoon',
            en: 'I have a 6 to 12 month window—I can invest time in mastering a strong, high-income skill',
          },
          {
            key: 'C',
            roman:
              'Mujhe fori paison ka dabao nahi, main long-term apna karobar ya bara career build karna chahta/chahti hoon',
            en: 'I have no immediate financial pressure; I want to build a long-term business or major career',
          },
          {
            key: 'OTHER',
            isOther: true,
            roman: 'Other: (Apni maali haqeeqat yahan likhein)',
            en: 'Other: (Describe your financial reality here)',
          },
        ],
      },
      {
        id: 'Q22',
        number: 22,
        submitNumber: 6,
        kind: 'mcq_with_other',
        prompt: {
          roman:
            'Agar aapko aaj 3 lakh rupay aur 6 maah ka waqt milay, to aapka qudrati dimagh kis faislay par mutmain hoga?',
          en: 'If you were given PKR 300,000 and 6 months today, which decision would give your mind the deepest satisfaction?',
        },
        options: [
          {
            key: 'A',
            roman:
              'Ek mustahkam aur mehfooz mulazmat (job) ke liye zaroori qualification ya professional course mukammal karna',
            en: 'Completing a qualification or professional course for a stable, secure job',
          },
          {
            key: 'B',
            roman:
              'Koi high-demand digital ya technical skill seekh kar ghar baithay freelancing ya remote work shuru karna',
            en: 'Learning a high-demand digital or technical skill to start freelancing or remote work from home',
          },
          {
            key: 'C',
            roman:
              'Koi chhota karobar, e-commerce ya apna brand shuru kar ke risk lena',
            en: 'Taking a calculated risk to launch a small business, e-commerce store, or personal brand',
          },
          {
            key: 'OTHER',
            isOther: true,
            roman: 'Other: (Aap is sarmaye ka kya karenge?)',
            en: 'Other: (What would you do with this capital?)',
          },
        ],
      },
      {
        id: 'Q23',
        number: 23,
        submitNumber: 6,
        kind: 'mcq_with_other',
        prompt: {
          roman:
            'Apni maujooda masroofiyat ke saath aap rozana kitna waqt poori tawajjo (focus) ke saath naye hunar ya career ki tayyari ko de sakte hain?',
          en: 'Alongside your current routine, how many focused hours per day can you dedicate to learning a new skill or building your career?',
        },
        options: [
          {
            key: 'A',
            roman: 'Rozana 1 se 2 ghantay',
            en: '1 to 2 hours daily',
          },
          {
            key: 'B',
            roman: 'Rozana 3 se 5 ghantay',
            en: '3 to 5 hours daily',
          },
          {
            key: 'C',
            roman: 'Rozana 6 ghantay ya is se zyada',
            en: '6 hours or more daily',
          },
          {
            key: 'OTHER',
            isOther: true,
            roman: 'Other: (Apna waqt khud likhein)',
            en: 'Other: (Write your daily availability here)',
          },
        ],
      },
      {
        id: 'Q24',
        number: 24,
        submitNumber: 6,
        kind: 'mcq_with_other',
        prompt: {
          roman:
            'Aapke paas is waqt seekhne aur kaam karne ke liye kaunse wasail (resources) maujood hain?',
          en: 'What tools and resources do you currently have to learn and work?',
        },
        options: [
          {
            key: 'A',
            roman:
              'Laptop/PC aur acha internet maujood hai—main online/remote ya tech field mein kaam kar sakta/sakti hoon',
            en: 'I have a Laptop/PC and good internet—I can work in online, remote, or tech fields',
          },
          {
            key: 'B',
            roman:
              'Sirf mobile phone maujood hai, lekin main field work, local business ya mobile-based skills se shuruat kar sakta/sakti hoon',
            en: 'I only have a mobile phone, so I need mobile-based skills, field work, or local business paths',
          },
          {
            key: 'C',
            roman:
              'Mere paas abhi digital wasail mehdood hain, mujhe aisa raasta chahiye jo kam wasail mein ground par shuru ho sake',
            en: 'My digital resources are currently limited; I need a low-resource path that can start on the ground',
          },
          {
            key: 'OTHER',
            isOther: true,
            roman: 'Other: (Apne wasail aur mahaul ki tafseel likhein)',
            en: 'Other: (Describe your resources and environment here)',
          },
        ],
      },
    ],
  },
  {
    submitNumber: 7,
    submitCode: 'Submit 07',
    questionRange: 'Q25–Q27',
    title: {
      roman: 'Poshida Rukawatein Aur Hatmi Azm',
      en: 'Hidden Blocks & Final Commitment',
    },
    subtitle: {
      roman: 'Andaruni khauf, ghair-samjhota usool aur zindagi ki asal haqeeqat',
      en: 'Inner mental block, non-negotiable principle & final real-life truth',
    },
    questions: [
      {
        id: 'Q25',
        number: 25,
        submitNumber: 7,
        kind: 'mcq_with_other',
        prompt: {
          roman:
            'Jab aap apne mustaqbil ke baray khwab dekhte hain, to aapke andar ki kaunsi awaaz aksar aapke qadam rok leti hai?',
          en: 'When you think about big dreams for your future, which inner voice most often stops you from taking action?',
        },
        options: [
          {
            key: 'A',
            roman:
              '"Mujh mein shayad itni qabliyat nahi ya main doosron se peechay reh gaya/gayi hoon"',
            en: '"Maybe I don\'t have enough ability, or I\'ve already fallen behind others"',
          },
          {
            key: 'B',
            roman: '"Agar nakam ho gaya/gayi to ghar walay aur log kya kahenge?"',
            en: '"What will my family and society say if I fail?"',
          },
          {
            key: 'C',
            roman:
              '"Mujhe samajh hi nahi aata ke shuruat kahan se karoon, raastay bohat zyada hain"',
            en: '"I don\'t even know where to start—there are too many confusing paths"',
          },
          {
            key: 'OTHER',
            isOther: true,
            roman: 'Other: (Apni sab se bari andaruni rukawat khud likhein)',
            en: 'Other: (Write your biggest inner block here)',
          },
        ],
      },
      {
        id: 'Q26',
        number: 26,
        submitNumber: 7,
        kind: 'mcq_with_other',
        prompt: {
          roman:
            'Apne mustaqbil ke career mein woh kaunsi ek cheez hai jis par aap kabhi samjhota (compromise) nahi kar sakte?',
          en: 'In your future career, what is the one non-negotiable principle you will never compromise on?',
        },
        options: [
          {
            key: 'A',
            roman: 'Halal aur izat-dar kamai, chahe shuru mein kam ho',
            en: 'Halal and dignified income, even if it starts small',
          },
          {
            key: 'B',
            roman:
              'Apni azaadi aur waqt ka ikhtiyar (kisi ki sakht pabandi na ho)',
            en: 'Personal freedom and control over my time (no rigid micromanagement)',
          },
          {
            key: 'C',
            roman:
              'Tez taraqqi aur behtareen maali munafa (high income growth)',
            en: 'Rapid growth and strong financial profit (high income potential)',
          },
          {
            key: 'OTHER',
            isOther: true,
            roman: 'Other: (Apna usool yahan likhein)',
            en: 'Other: (Write your non-negotiable principle here)',
          },
        ],
      },
      {
        id: 'Q27',
        number: 27,
        submitNumber: 7,
        kind: 'voice_text',
        prompt: {
          roman:
            'Aakhri aur sab se ahem sawal: Apni zindagi, sehat, ghar ke halaat ya maazi ki koi ek aisi haqeeqat batayein jo hum abhi tak nahi jaan sakay aur jo aapke career ke faislay par asar dal sakti hai—taake hum aapke liye bilkul haqeeqat par mabni report banayein?',
          en: "Final and most important question: Share one real truth about your life, health, family situation, or past that we haven't uncovered yet and that could impact your career decision—so we can build a truly realistic roadmap for you.",
        },
        placeholder: {
          roman: 'Apni zati haqeeqat likhein ya Mic se batayein...',
          en: 'Share your honest real-life context or tap the Mic...',
        },
      },
    ],
  },
];

export const CAREER_QUESTIONS_27: CareerQuestionDefinition27[] =
  CAREER_SUBMITS.flatMap((s) => s.questions);

export function getCareerSubmitByNumber(
  submitNumber: number
): CareerSubmitDefinition27 | undefined {
  return CAREER_SUBMITS.find((s) => s.submitNumber === submitNumber);
}

export function getCareerQuestion27(
  id?: CareerQuestionId27 | null
): CareerQuestionDefinition27 | undefined {
  if (!id) return undefined;
  return CAREER_QUESTIONS_27.find((q) => q.id === id);
}

const CAREER_SUBMIT_REACTIONS: Record<1 | 2 | 3 | 4 | 5 | 6 | 7, string> = {
  1: 'Zabardast!',
  2: 'Kamaal Yaar!',
  3: 'Bohot Khoob!',
  4: 'Fantastic!',
  5: "That's Great!",
  6: 'Bohot Acha!',
  7: 'Mukammal! Aap ke saare marhalay poore ho chuke hain, ab aapka career blueprint tayyar ho raha hai.',
};

export function getCareerSubmitReactionPhrase(
  completedSubmitNumber: number
): string {
  if (completedSubmitNumber >= 1 && completedSubmitNumber <= 7) {
    return CAREER_SUBMIT_REACTIONS[
      completedSubmitNumber as 1 | 2 | 3 | 4 | 5 | 6 | 7
    ];
  }
  return 'Zabardast!';
}

export function getCareerSubmitOpeningText(
  submitNumber: 1 | 2 | 3 | 4 | 5 | 6 | 7,
  _lang: Language
): string {
  const submit = getCareerSubmitByNumber(submitNumber);
  if (!submit || !submit.questions[0]) return '';
  // Spoken voice dialogues from Fatima Zara AI always display in Roman Urdu regardless of UI language toggle.
  const firstPrompt = submit.questions[0].prompt.roman;

  if (submitNumber === 1) {
    const header = `Dil se mubarakbaad! Aapka 7-Submit Career Discovery Assessment unlock ho chuka hai — chaliye ${submit.submitCode}: ${submit.title.roman} se shuru karte hain.`;
    return deduplicateVoiceText(`${header}\n\n${firstPrompt}`);
  }

  const prevNumber = submitNumber - 1;
  const prev = getCareerSubmitByNumber(prevNumber);
  const reaction = getCareerSubmitReactionPhrase(prevNumber);
  const header = `${reaction} Aapka ${prev?.submitCode || `Submit 0${prevNumber}`}: ${prev?.title.roman || ''} 100% mukammal ho chuka hai. Ab chalte hain ${submit.submitCode}: ${submit.title.roman} ki taraf:`;

  return deduplicateVoiceText(`${header}\n\n${firstPrompt}`);
}

export function getCareerCompletionMessageText(
  firstName: string,
  lang: Language
): string {
  const finalReaction = getCareerSubmitReactionPhrase(7);
  const raw =
    lang === 'roman'
      ? `${finalReaction} Shukriya ${firstName}! Maine aapki shakhsiyat, seekhne ke DNA, wasail aur zindagi ki haqeeqat ke mutabiq complete Career Intelligence Report tayar karne ka process shuru kar diya hai.`
      : `${finalReaction} Thank you ${firstName}! We are now synthesizing your complete Career Intelligence Report calibrated to your traits, resources, and real-life goals.`;
  return deduplicateVoiceText(raw);
}

export function getAnsweredCareerCount27(answers: StudentAnswers): number {
  const map = answers.career_answers_27 || {};
  return CAREER_QUESTIONS_27.filter((q) => Boolean(map[q.id])).length;
}

export function getCareerSubmitProgress(
  answers: StudentAnswers,
  submitNumber: 1 | 2 | 3 | 4 | 5 | 6 | 7,
  lang: Language = 'roman'
): {
  total: number;
  answered: number;
  complete: boolean;
  summaryTrait: string;
} {
  const submit = getCareerSubmitByNumber(submitNumber);
  if (!submit) {
    return { total: 0, answered: 0, complete: false, summaryTrait: '' };
  }
  const map = answers.career_answers_27 || {};
  const answeredEntries = submit.questions
    .map((q) => map[q.id])
    .filter((e): e is CareerAnswer27Entry => Boolean(e));

  const total = submit.questions.length;
  const answered = answeredEntries.length;
  const complete = total > 0 && answered >= total;

  let summaryTrait = '';
  if (answeredEntries.length > 0) {
    const pick =
      answeredEntries[answeredEntries.length - 1];
    summaryTrait = formatCareer27AnswerDisplay(pick, lang);
  }

  return { total, answered, complete, summaryTrait };
}

export function getCompletedCareerSubmitsCount(answers: StudentAnswers): number {
  return CAREER_SUBMITS.filter(
    (s) => getCareerSubmitProgress(answers, s.submitNumber).complete
  ).length;
}

export function getNextUnansweredCareerQuestion(answers: StudentAnswers): {
  submitIndex: number;
  submitNumber: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  submit: CareerSubmitDefinition27;
  question: CareerQuestionDefinition27;
  questionIndexInSubmit: number;
  totalInSubmit: number;
  globalIndex: number;
} | null {
  const map = answers.career_answers_27 || {};
  let globalIndex = 0;

  for (let sIdx = 0; sIdx < CAREER_SUBMITS.length; sIdx += 1) {
    const submit = CAREER_SUBMITS[sIdx];
    for (let qIdx = 0; qIdx < submit.questions.length; qIdx += 1) {
      const q = submit.questions[qIdx];
      if (!map[q.id]) {
        return {
          submitIndex: sIdx,
          submitNumber: submit.submitNumber,
          submit,
          question: q,
          questionIndexInSubmit: qIdx,
          totalInSubmit: submit.questions.length,
          globalIndex,
        };
      }
      globalIndex += 1;
    }
  }

  return null;
}

export function formatCareer27AnswerDisplay(
  entry: CareerAnswer27Entry,
  lang: Language = 'roman'
): string {
  const q = getCareerQuestion27(entry.questionId);
  if (entry.textResponse && entry.selectedOption) {
    return `${entry.selectedOption} — ${entry.textResponse}`;
  }
  if (entry.textResponse) {
    return entry.textResponse;
  }
  if (entry.selectedOption && q?.options) {
    const matchedOpt = q.options.find((o) => o.key === entry.selectedOption);
    if (matchedOpt) {
      return `${matchedOpt.key} — ${matchedOpt[lang]}`;
    }
    return entry.selectedOption;
  }
  return '';
}

export function deriveCareerLegacyFieldsFrom27(
  qId: CareerQuestionId27,
  entry: CareerAnswer27Entry,
  formattedText: string,
  prevAnswers: StudentAnswers
): Partial<StudentAnswers> {
  const patch: Partial<StudentAnswers> = {};

  if (qId === 'Q01') {
    patch.nameAndAge = formattedText;
    patch.proudAchievement = prevAnswers.proudAchievement || formattedText;
  } else if (qId === 'Q02') {
    patch.interest = formattedText;
  } else if (qId === 'Q03') {
    patch.careerGoal = prevAnswers.careerGoal || formattedText;
  } else if (qId === 'Q08') {
    patch.proudAchievement = formattedText;
  } else if (qId === 'Q11') {
    patch.interest = formattedText;
  } else if (qId === 'Q19') {
    patch.experience = formattedText;
  } else if (qId === 'Q20') {
    patch.proudAchievement = formattedText;
    patch.experience = prevAnswers.experience || formattedText;
  } else if (qId === 'Q21' || qId === 'Q22') {
    patch.careerGoal = formattedText;
  } else if (qId === 'Q23') {
    if (entry.selectedOption === 'A') {
      patch.dailyHours = '1–2 Hours Daily';
    } else if (entry.selectedOption === 'B') {
      patch.dailyHours = '3–5 Hours Daily';
    } else if (entry.selectedOption === 'C') {
      patch.dailyHours = '6+ Hours Daily';
    } else {
      patch.dailyHours = formattedText;
    }
  } else if (qId === 'Q24') {
    if (entry.selectedOption === 'A') {
      patch.device = 'Laptop / PC Hai 💻';
    } else if (entry.selectedOption === 'B') {
      patch.device = 'Sirf Mobile Hai 📱';
    } else if (entry.selectedOption === 'C') {
      patch.device = 'Limited Digital Resources (Ground / Low-Resource)';
    } else {
      patch.device = formattedText;
    }
  } else if (qId === 'Q25') {
    patch.biggestFear = formattedText;
  } else if (qId === 'Q27') {
    patch.realLifeConstraint = formattedText;
  }

  return patch;
}
