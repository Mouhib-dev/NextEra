import { TUNISIAN_WILAYAS, WILAYA_LABELS } from '../data/tunisiaData'

export type Locale = 'EN' | 'FR' | 'AR'
export type ModalKind = 'support' | 'terms' | 'privacy'

type ModalSection = {
  heading: string
  body: string
}

export type ModalContent = {
  title: string
  intro: string
  draftNote?: string
  contactLabel?: string
  sections: ModalSection[]
}

export type AuthCopy = {
  languageLabel: string
  authOptionsLabel: string
  switchToLightMode: string
  switchToDarkMode: string
  support: string
  help: string
  terms: string
  privacy: string
  close: string
  madeForTunisia: string
  headline: string
  features: { title: string; description: string }[]
  mobileIntro: string
  signInTab: string
  createAccountTab: string
  signInTitle: string
  createAccountTitle: string
  signInDescription: string
  createAccountDescription: string
  fullName: string
  fullNamePlaceholder: string
  username: string
  usernamePlaceholder: string
  email: string
  emailPlaceholder: string
  password: string
  passwordPlaceholder: string
  passwordHint: string
  showPassword: string
  hidePassword: string
  dateOfBirth: string
  wilaya: string
  selectWilaya: string
  agreePrefix: string
  agreeJoin: string
  agreeSuffix: string
  signInButton: string
  createAccountButton: string
  forgotPassword: string
  or: string
  continueGoogle: string
  browseGuest: string
  passwordReset: string
  googleSignIn: string
  guestBrowsing: string
  signInSuccess: string
  createAccountSuccess: string
  unavailable: string
  validation: {
    fullName: string
    usernameRequired: string
    usernameInvalid: string
    emailRequired: string
    emailInvalid: string
    passwordRequired: string
    passwordInvalid: string
    dateRequired: string
    ageRestricted: string
    wilayaRequired: string
    termsRequired: string
  }
  modals: Record<ModalKind, ModalContent>
}

const translations: Record<Locale, AuthCopy> = {
  EN: {
    languageLabel: 'Choose language',
    authOptionsLabel: 'Choose sign-in option',
    switchToLightMode: 'Switch to light mode',
    switchToDarkMode: 'Switch to dark mode',
    support: 'Support',
    help: 'Help & Support',
    terms: 'Terms of Service',
    privacy: 'Privacy Policy',
    close: 'Close',
    madeForTunisia: 'MADE FOR TUNISIA',
    headline:
      "Share your moments, discover Tunisia's pulse, and build your community.",
    features: [
      {
        title: 'Express & Share',
        description: 'Share your everyday moments effortlessly.',
      },
      {
        title: 'Explore Tunisia',
        description: 'Feel the pulse of Tunisia around you.',
      },
      {
        title: 'Grow Your Project',
        description: 'Showcase your passion and grow your audience.',
      },
    ],
    mobileIntro: "A home for Tunisia's creators and communities.",
    signInTab: 'Sign In',
    createAccountTab: 'Create Account',
    signInTitle: 'Welcome back',
    createAccountTitle: 'Join Nextera',
    signInDescription: 'Sign in to pick up where you left off.',
    createAccountDescription: 'Create your account and find your community.',
    fullName: 'Full name',
    fullNamePlaceholder: 'Your name',
    username: 'Username',
    usernamePlaceholder: '@username',
    email: 'Email address',
    emailPlaceholder: 'you@example.com',
    password: 'Password',
    passwordPlaceholder: 'Create a strong password',
    passwordHint: '8+ characters, with an uppercase letter, a number, and a symbol.',
    showPassword: 'Show password',
    hidePassword: 'Hide password',
    dateOfBirth: 'Date of birth',
    wilaya: 'Tunisian governorate (Wilaya)',
    selectWilaya: 'Select your governorate',
    agreePrefix: 'I agree to the',
    agreeJoin: 'and',
    agreeSuffix: '.',
    signInButton: 'Sign In',
    createAccountButton: 'Create Account',
    forgotPassword: 'Forgot password?',
    or: 'or',
    continueGoogle: 'Continue with Google',
    browseGuest: 'Continue as guest',
    passwordReset: 'Password reset',
    googleSignIn: 'Google sign-in',
    guestBrowsing: 'Guest browsing',
    signInSuccess: 'Your details look good. Sign-in will be available soon.',
    createAccountSuccess: 'Check your email to confirm your new account.',
    unavailable: '{action} is not connected yet.',
    validation: {
      fullName: 'Please enter your full name.',
      usernameRequired: 'Please choose a username.',
      usernameInvalid: 'Use 3–20 letters, numbers, dots, or underscores.',
      emailRequired: 'Please enter your email address.',
      emailInvalid: 'Enter a valid email address.',
      passwordRequired: 'Please enter your password.',
      passwordInvalid:
        'Use 8+ characters, including an uppercase letter, a number, and a symbol.',
      dateRequired: 'Please enter your date of birth.',
      ageRestricted: 'You must be at least 13 years old to create an account.',
      wilayaRequired: 'Please select your governorate.',
      termsRequired: 'You must agree before creating an account.',
    },
    modals: {
      support: {
        title: 'Help & Support',
        intro: 'Need a hand? Contact our team and include the email on your account.',
        contactLabel: 'Email our support team',
        sections: [
          {
            heading: 'Quick help',
            body:
              'Password access: use “Forgot password?” on the sign-in form once account recovery is available.\n\nAccount or profile: include your username and a short description of the issue.\n\nReport harmful content: include the post link or username so our moderation team can locate it.',
          },
          {
            heading: 'Response times',
            body:
              'We aim to respond as soon as possible. Please do not send passwords, payment details, or identity documents by email.',
          },
        ],
      },
      terms: {
        title: 'Terms of Service',
        intro:
          'These terms describe the basic rules for using Nextera. By creating an account or using the service, you agree to follow them and applicable law.',
        draftNote:
          'Legal draft for product planning; have Tunisian counsel review it before launch. It is not legal advice and does not limit rights that cannot lawfully be waived.',
        sections: [
          {
            heading: 'Eligibility and account details',
            body:
              'You must be at least 13 years old to create an account. You are responsible for providing accurate details, keeping your credentials secure, and activity carried out through your account. If applicable law requires a parent or guardian’s consent, you must obtain it.',
          },
          {
            heading: 'Your uploads and prohibited conduct',
            body:
              'You are 100% legally responsible, as between you and Nextera and to the fullest extent permitted by law, for every item you upload and for securing all necessary rights, permissions, and consents. Do not upload copyrighted music, video, images, or other material without authorization. The service strictly prohibits nudity or immoral/sexually explicit material, hate speech, harassment, incitement or depictions of violence, hacking or attempts to bypass security, and financial scams or deceptive schemes. You must not use Nextera to break the law or infringe another person’s rights.',
          },
          {
            heading: 'Moderation and account action',
            body:
              'Nextera’s administration may review, restrict, or remove content immediately, with or without prior notice, and may suspend or permanently ban an account when content or conduct breaches these terms, creates risk, or is unlawful. These actions are subject to applicable law and do not prevent you from exercising any rights available to you.',
          },
          {
            heading: 'Gifts, promotions, and platform features',
            body:
              'Digital gifts, promotions, visibility tools, and similar features are discretionary platform features. Their availability, eligibility, and terms may change or end. They do not promise employment, a business opportunity, fixed income, or guaranteed earnings, and create no entitlement unless a separate written agreement says otherwise.',
          },
          {
            heading: 'Service changes and applicable rules',
            body:
              'Features may change as Nextera develops. We will communicate material term changes through an appropriate notice. Tunisian law applies where relevant, subject to mandatory rules and protections that cannot be excluded by contract.',
          },
        ],
      },
      privacy: {
        title: 'Privacy Policy',
        intro:
          'This draft explains how Nextera expects to handle personal data for accounts and community features.',
        draftNote:
          'Draft for review against Tunisia’s Organic Law No. 2004-63 on personal data protection and current INPDP requirements. It is not a compliance certification or legal advice. Confirm the controller identity, retention periods, hosting, and any required INPDP formalities before launch.',
        contactLabel: 'Privacy questions and requests',
        sections: [
          {
            heading: 'Data we use and why',
            body:
              'Account details such as your name, username, email address, date of birth, and selected Wilaya are used to create and maintain your account, apply age safeguards, show your chosen profile details, and support local discovery. Posts, interactions, reports, and messages to support are used to provide community features, moderate the service, and respond to you. Basic device and security logs may be used to protect accounts, diagnose faults, and prevent abuse.',
          },
          {
            heading: 'Wilaya, location, and visibility',
            body:
              'Your selected Wilaya may be displayed as an approximate area to support local discovery. The sign-up form does not ask for your exact GPS coordinates. Do not include an address or other precise location in public posts unless you intend to share it. The visibility of profile details and content depends on the product settings available to you.',
          },
          {
            heading: 'Sharing and transfers',
            body:
              'Data may be handled by service providers needed to host, secure, and operate Nextera, and may be disclosed where required by law or to address safety and rights concerns. Before launch, Nextera must identify its providers, hosting locations, any international transfers, and the safeguards or authorizations required by Tunisian law.',
          },
          {
            heading: 'Retention and your choices',
            body:
              'You may request access to or correction of your account data and request account deletion by writing to support@nextera.tn. Deletion may take time and some information may be retained when required by law, needed to resolve disputes, or necessary to protect the service. Confirm the operational retention schedule before launch. You may also have rights to object or make a complaint to the competent authority, including the INPDP, as provided by applicable law.',
          },
          {
            heading: 'Security',
            body:
              'Nextera should apply safeguards proportionate to the sensitivity and risk of the data, limit staff access, and review its security practices. No online service can promise absolute security. Before collecting real user data, the operator should document the actual technical and organizational measures used and provide a contact for privacy requests.',
          },
        ],
      },
    },
  },
  FR: {
    languageLabel: 'Choisir la langue',
    authOptionsLabel: 'Choisir une option de connexion',
    switchToLightMode: 'Passer en mode clair',
    switchToDarkMode: 'Passer en mode sombre',
    support: 'Assistance',
    help: 'Aide et assistance',
    terms: 'Conditions d’utilisation',
    privacy: 'Politique de confidentialité',
    close: 'Fermer',
    madeForTunisia: 'PENSÉ POUR LA TUNISIE',
    headline:
      'Partagez vos moments, découvrez le rythme de la Tunisie et créez votre communauté.',
    features: [
      {
        title: 'Exprimez et partagez',
        description: 'Partagez vos moments du quotidien, tout simplement.',
      },
      {
        title: 'Explorez la Tunisie',
        description: 'Ressentez le pouls de la Tunisie autour de vous.',
      },
      {
        title: 'Faites grandir votre projet',
        description: 'Mettez votre passion en lumière et élargissez votre audience.',
      },
    ],
    mobileIntro: 'Le lieu de rencontre des créateurs et des communautés de Tunisie.',
    signInTab: 'Connexion',
    createAccountTab: 'Créer un compte',
    signInTitle: 'Ravi de vous revoir',
    createAccountTitle: 'Rejoignez Nextera',
    signInDescription: 'Connectez-vous pour reprendre là où vous en étiez.',
    createAccountDescription: 'Créez votre compte et trouvez votre communauté.',
    fullName: 'Nom complet',
    fullNamePlaceholder: 'Votre nom',
    username: 'Nom d’utilisateur',
    usernamePlaceholder: '@identifiant',
    email: 'Adresse e-mail',
    emailPlaceholder: 'vous@exemple.com',
    password: 'Mot de passe',
    passwordPlaceholder: 'Créez un mot de passe fort',
    passwordHint: '8 caractères ou plus, avec une majuscule, un chiffre et un symbole.',
    showPassword: 'Afficher le mot de passe',
    hidePassword: 'Masquer le mot de passe',
    dateOfBirth: 'Date de naissance',
    wilaya: 'Gouvernorat tunisien (Wilaya)',
    selectWilaya: 'Choisissez votre gouvernorat',
    agreePrefix: 'J’accepte les',
    agreeJoin: 'et la',
    agreeSuffix: '.',
    signInButton: 'Connexion',
    createAccountButton: 'Créer un compte',
    forgotPassword: 'Mot de passe oublié ?',
    or: 'ou',
    continueGoogle: 'Continuer avec Google',
    browseGuest: 'Continuer en tant qu’invité',
    passwordReset: 'Réinitialisation du mot de passe',
    googleSignIn: 'Connexion Google',
    guestBrowsing: 'Navigation en invité',
    signInSuccess: 'Vos informations sont valides. La connexion sera bientôt disponible.',
    createAccountSuccess: 'Consultez votre e-mail pour confirmer votre compte.',
    unavailable: '{action} n’est pas encore disponible.',
    validation: {
      fullName: 'Veuillez saisir votre nom complet.',
      usernameRequired: 'Veuillez choisir un nom d’utilisateur.',
      usernameInvalid: 'Utilisez 3 à 20 lettres, chiffres, points ou tirets bas.',
      emailRequired: 'Veuillez saisir votre adresse e-mail.',
      emailInvalid: 'Saisissez une adresse e-mail valide.',
      passwordRequired: 'Veuillez saisir votre mot de passe.',
      passwordInvalid:
        'Utilisez au moins 8 caractères, avec une majuscule, un chiffre et un symbole.',
      dateRequired: 'Veuillez saisir votre date de naissance.',
      ageRestricted: 'Vous devez avoir au moins 13 ans pour créer un compte.',
      wilayaRequired: 'Veuillez choisir votre gouvernorat.',
      termsRequired: 'Vous devez accepter les conditions pour créer un compte.',
    },
    modals: {
      support: {
        title: 'Aide et assistance',
        intro: 'Besoin d’aide ? Écrivez-nous en indiquant l’adresse e-mail associée à votre compte.',
        contactLabel: 'Écrire à notre équipe d’assistance',
        sections: [
          {
            heading: 'Aide rapide',
            body:
              'Accès au mot de passe : utilisez « Mot de passe oublié ? » sur le formulaire de connexion lorsque la récupération du compte sera disponible.\n\nCompte ou profil : indiquez votre nom d’utilisateur et décrivez brièvement le problème.\n\nSignaler un contenu préjudiciable : joignez le lien de la publication ou le nom d’utilisateur afin que notre équipe de modération puisse la retrouver.',
          },
          {
            heading: 'Délai de réponse',
            body:
              'Nous nous efforçons de répondre dès que possible. N’envoyez jamais de mot de passe, de données de paiement ou de pièce d’identité par e-mail.',
          },
        ],
      },
      terms: {
        title: 'Conditions d’utilisation',
        intro:
          'Ces conditions définissent les règles essentielles d’utilisation de Nextera. En créant un compte ou en utilisant le service, vous acceptez de les respecter ainsi que la loi applicable.',
        draftNote:
          'Projet juridique à faire examiner par un conseil tunisien avant lancement. Ce texte ne constitue pas un conseil juridique et ne limite pas les droits auxquels la loi interdit de renoncer.',
        sections: [
          {
            heading: 'Âge et informations du compte',
            body:
              'Vous devez avoir au moins 13 ans pour créer un compte. Vous êtes responsable de l’exactitude des informations fournies, de la sécurité de vos identifiants et de l’activité effectuée depuis votre compte. Si la loi applicable exige le consentement d’un parent ou tuteur, vous devez l’obtenir.',
          },
          {
            heading: 'Vos publications et les comportements interdits',
            body:
              'Dans toute la mesure permise par la loi, vous assumez seul l’entière responsabilité juridique, vis-à-vis de Nextera, de chaque contenu publié et de l’obtention des droits, autorisations et consentements nécessaires. Ne publiez pas de musique, vidéos, images ou autres œuvres protégées sans autorisation. Sont strictement interdits : la nudité ou les contenus immoraux/sexuellement explicites, les discours haineux, le harcèlement, l’incitation ou la représentation de la violence, le piratage ou le contournement de la sécurité, ainsi que les escroqueries financières et pratiques trompeuses. N’utilisez pas Nextera pour enfreindre la loi ou les droits d’autrui.',
          },
          {
            heading: 'Modération et mesures sur les comptes',
            body:
              'L’administration de Nextera peut examiner, restreindre ou supprimer immédiatement un contenu, avec ou sans préavis, et suspendre ou bannir définitivement un compte lorsque le contenu ou le comportement enfreint ces conditions, crée un risque ou est illicite. Ces mesures restent soumises à la loi applicable et ne vous privent pas des droits dont vous disposez.',
          },
          {
            heading: 'Cadeaux, promotions et fonctionnalités',
            body:
              'Les cadeaux numériques, promotions, outils de visibilité et fonctionnalités similaires sont proposés à la discrétion de la plateforme. Leur disponibilité, leurs critères et leurs conditions peuvent changer ou prendre fin. Ils ne constituent ni une promesse d’emploi, ni une opportunité commerciale, ni un revenu fixe ou garanti, et ne créent aucun droit à paiement sans accord écrit distinct.',
          },
          {
            heading: 'Évolution du service et règles applicables',
            body:
              'Les fonctionnalités peuvent évoluer avec Nextera. Toute modification importante des conditions fera l’objet d’une information appropriée. Le droit tunisien s’applique lorsque cela est pertinent, sous réserve des règles impératives et des protections auxquelles il ne peut être dérogé.',
          },
        ],
      },
      privacy: {
        title: 'Politique de confidentialité',
        intro:
          'Ce projet présente la manière dont Nextera prévoit de traiter les données personnelles liées aux comptes et aux fonctionnalités communautaires.',
        draftNote:
          'Projet à vérifier au regard de la loi organique tunisienne n° 2004-63 relative à la protection des données personnelles et des exigences actuelles de l’INPDP. Ce texte ne certifie pas la conformité et ne constitue pas un conseil juridique. Confirmez avant lancement l’identité du responsable, les durées de conservation, l’hébergement et les formalités INPDP éventuellement requises.',
        contactLabel: 'Questions et demandes relatives aux données',
        sections: [
          {
            heading: 'Données utilisées et finalités',
            body:
              'Les informations du compte (nom, nom d’utilisateur, e-mail, date de naissance et gouvernorat choisi) servent à créer et gérer le compte, appliquer les mesures d’âge, afficher les informations de profil choisies et faciliter la découverte locale. Les publications, interactions, signalements et messages au support servent aux fonctionnalités communautaires, à la modération et au traitement de vos demandes. Des journaux techniques et de sécurité de base peuvent aider à protéger les comptes, diagnostiquer les incidents et prévenir les abus.',
          },
          {
            heading: 'Gouvernorat, localisation et visibilité',
            body:
              'Le gouvernorat choisi peut être affiché comme zone approximative pour faciliter la découverte locale. Le formulaire d’inscription ne demande pas vos coordonnées GPS précises. N’indiquez pas d’adresse ou d’autre localisation exacte dans une publication publique si vous ne souhaitez pas la partager. La visibilité des profils et contenus dépend des paramètres proposés par le produit.',
          },
          {
            heading: 'Partage et transferts',
            body:
              'Les données peuvent être traitées par les prestataires nécessaires à l’hébergement, à la sécurité et au fonctionnement de Nextera, et communiquées lorsque la loi l’exige ou pour répondre à des enjeux de sécurité et de droits. Avant le lancement, Nextera doit identifier ses prestataires, lieux d’hébergement, éventuels transferts internationaux et garanties ou autorisations requises par le droit tunisien.',
          },
          {
            heading: 'Conservation et vos choix',
            body:
              'Vous pouvez demander l’accès à vos données de compte, leur rectification ou la suppression du compte en écrivant à support@nextera.tn. La suppression peut prendre du temps ; certaines informations peuvent être conservées si la loi l’exige, pour régler un litige ou protéger le service. Le calendrier de conservation opérationnel doit être confirmé avant lancement. Selon la loi applicable, vous pouvez également vous opposer à certains traitements ou saisir l’autorité compétente, notamment l’INPDP.',
          },
          {
            heading: 'Sécurité',
            body:
              'Nextera devrait appliquer des mesures de protection proportionnées à la sensibilité et aux risques des données, limiter l’accès du personnel et revoir ses pratiques de sécurité. Aucun service en ligne ne peut garantir une sécurité absolue. Avant de collecter de vraies données, l’exploitant doit documenter les mesures techniques et organisationnelles réellement mises en place et fournir un contact pour les demandes liées à la vie privée.',
          },
        ],
      },
    },
  },
  AR: {
    languageLabel: 'اختر اللغة',
    authOptionsLabel: 'اختر طريقة تسجيل الدخول',
    switchToLightMode: 'التبديل إلى الوضع الفاتح',
    switchToDarkMode: 'التبديل إلى الوضع الداكن',
    support: 'الدعم',
    help: 'المساعدة والدعم',
    terms: 'شروط الخدمة',
    privacy: 'سياسة الخصوصية',
    close: 'إغلاق',
    madeForTunisia: 'صُنع من أجل تونس',
    headline: 'شارك لحظاتك، اكتشف نبض تونس، وابنِ مجتمعك.',
    features: [
      {
        title: 'عبّر وشارك',
        description: 'شارك أجمل لحظاتك بكل عفوية.',
      },
      {
        title: 'اكتشف تونس',
        description: 'اكتشف نبض تونس وتواصل مع مجتمعك.',
      },
      {
        title: 'طوّر مشروعك',
        description: 'أبرز مشروعك ووسّع دائرة جمهورك.',
      },
    ],
    mobileIntro: 'مساحة تجمع صنّاع المحتوى والمجتمعات التونسية.',
    signInTab: 'تسجيل الدخول',
    createAccountTab: 'إنشاء حساب',
    signInTitle: 'مرحبًا بعودتك',
    createAccountTitle: 'انضم إلى نكستيرا',
    signInDescription: 'سجّل الدخول للمتابعة من حيث توقفت.',
    createAccountDescription: 'أنشئ حسابك واكتشف مجتمعك.',
    fullName: 'الاسم الكامل',
    fullNamePlaceholder: 'اسمك',
    username: 'اسم المستخدم',
    usernamePlaceholder: '@اسم_المستخدم',
    email: 'البريد الإلكتروني',
    emailPlaceholder: 'you@example.com',
    password: 'كلمة المرور',
    passwordPlaceholder: 'أنشئ كلمة مرور قوية',
    passwordHint: '8 أحرف أو أكثر، مع حرف كبير ورقم ورمز خاص.',
    showPassword: 'إظهار كلمة المرور',
    hidePassword: 'إخفاء كلمة المرور',
    dateOfBirth: 'تاريخ الميلاد',
    wilaya: 'الولاية التونسية',
    selectWilaya: 'اختر ولايتك',
    agreePrefix: 'أوافق على',
    agreeJoin: 'و',
    agreeSuffix: '',
    signInButton: 'تسجيل الدخول',
    createAccountButton: 'إنشاء حساب',
    forgotPassword: 'نسيت كلمة المرور؟',
    or: 'أو',
    continueGoogle: 'المتابعة باستخدام Google',
    browseGuest: 'التصفح كزائر',
    passwordReset: 'إعادة تعيين كلمة المرور',
    googleSignIn: 'تسجيل الدخول باستخدام Google',
    guestBrowsing: 'التصفح كزائر',
    signInSuccess: 'بياناتك تبدو صحيحة. ستتوفر ميزة تسجيل الدخول قريبًا.',
    createAccountSuccess: 'تحقق من بريدك الإلكتروني لتأكيد حسابك الجديد.',
    unavailable: 'ميزة {action} غير متصلة بعد.',
    validation: {
      fullName: 'يرجى إدخال اسمك الكامل.',
      usernameRequired: 'يرجى اختيار اسم مستخدم.',
      usernameInvalid: 'استخدم من 3 إلى 20 حرفًا أو رقمًا أو نقطة أو شرطة سفلية.',
      emailRequired: 'يرجى إدخال بريدك الإلكتروني.',
      emailInvalid: 'أدخل عنوان بريد إلكتروني صالحًا.',
      passwordRequired: 'يرجى إدخال كلمة المرور.',
      passwordInvalid: 'استخدم 8 أحرف على الأقل مع حرف كبير ورقم ورمز خاص.',
      dateRequired: 'يرجى إدخال تاريخ ميلادك.',
      ageRestricted: 'يجب أن يكون عمرك 13 عامًا على الأقل لإنشاء حساب.',
      wilayaRequired: 'يرجى اختيار ولايتك.',
      termsRequired: 'يجب الموافقة على الشروط لإنشاء حساب.',
    },
    modals: {
      support: {
        title: 'المساعدة والدعم',
        intro: 'هل تحتاج إلى مساعدة؟ تواصل معنا وأرفق البريد الإلكتروني المرتبط بحسابك.',
        contactLabel: 'راسل فريق الدعم',
        sections: [
          {
            heading: 'مساعدة سريعة',
            body:
              'الوصول إلى كلمة المرور: استخدم «نسيت كلمة المرور؟» في نموذج الدخول عند توفر استعادة الحساب.\n\nالحساب أو الملف الشخصي: أرفق اسم المستخدم ووصفًا موجزًا للمشكلة.\n\nالإبلاغ عن محتوى ضار: أرفق رابط المنشور أو اسم المستخدم ليتمكن فريق الإشراف من العثور عليه.',
          },
          {
            heading: 'وقت الرد',
            body:
              'نسعى للرد في أقرب وقت ممكن. لا ترسل كلمات المرور أو بيانات الدفع أو وثائق الهوية عبر البريد الإلكتروني.',
          },
        ],
      },
      terms: {
        title: 'شروط الخدمة',
        intro:
          'توضح هذه الشروط القواعد الأساسية لاستخدام نكستيرا. بإنشاء حساب أو استخدام الخدمة، فإنك توافق على الالتزام بها وبالقوانين المعمول بها.',
        draftNote:
          'مسودة قانونية للتخطيط ويجب مراجعتها من مستشار قانوني تونسي قبل الإطلاق. لا تُعد هذه الصياغة استشارة قانونية ولا تنتقص من الحقوق التي لا يجوز التنازل عنها قانونًا.',
        sections: [
          {
            heading: 'الأهلية ومعلومات الحساب',
            body:
              'يجب أن يكون عمرك 13 عامًا على الأقل لإنشاء حساب. أنت مسؤول عن دقة المعلومات التي تقدمها، وحماية بيانات الدخول، والأنشطة التي تتم عبر حسابك. إذا كان القانون يوجب موافقة وليّ، فعليك الحصول عليها.',
          },
          {
            heading: 'المحتوى الذي تنشره والسلوك المحظور',
            body:
              'تتحمل وحدك كامل المسؤولية القانونية، في علاقتك مع نكستيرا وبالقدر الذي يسمح به القانون، عن كل محتوى تنشره وعن الحصول على الحقوق والأذونات والموافقات اللازمة. يُمنع نشر الموسيقى أو الفيديوهات أو الصور أو غيرها من الأعمال المحمية بحقوق الطبع والنشر دون إذن. يُحظر منعًا باتًا العري أو المحتوى غير الأخلاقي أو الجنسي الصريح، وخطاب الكراهية، والتحرش، والتحريض على العنف أو تصويره، والقرصنة أو محاولة تجاوز أنظمة الأمان، والاحتيال المالي أو المخططات المضللة. لا تستخدم نكستيرا لمخالفة القانون أو انتهاك حقوق الآخرين.',
          },
          {
            heading: 'الإشراف والإجراءات على الحسابات',
            body:
              'يجوز لإدارة نكستيرا مراجعة المحتوى أو تقييده أو إزالته فورًا، مع إشعار مسبق أو بدونه، كما يجوز لها تعليق الحساب أو حظره نهائيًا إذا خالف المحتوى أو السلوك هذه الشروط أو شكّل خطرًا أو كان مخالفًا للقانون. تخضع هذه الإجراءات للقانون المعمول به ولا تمنعك من ممارسة حقوقك القانونية.',
          },
          {
            heading: 'الهدايا والعروض وميزات المنصة',
            body:
              'الهدايا الرقمية والعروض وأدوات الظهور والميزات المشابهة ميزات اختيارية للمنصة. قد يتغير توفرها أو شروطها أو تنتهي. وهي لا تضمن وظيفة أو فرصة تجارية أو دخلًا ثابتًا أو أرباحًا مضمونة، ولا تنشئ استحقاقًا ما لم يوجد اتفاق كتابي منفصل.',
          },
          {
            heading: 'تغييرات الخدمة والقواعد المعمول بها',
            body:
              'قد تتغير ميزات نكستيرا مع تطور الخدمة. سنقدم إشعارًا مناسبًا بالتغييرات الجوهرية في الشروط. يسري القانون التونسي حيثما ينطبق، مع مراعاة القواعد الآمرة والحقوق التي لا يجوز استبعادها تعاقديًا.',
          },
        ],
      },
      privacy: {
        title: 'سياسة الخصوصية',
        intro:
          'توضح هذه المسودة كيفية تعامل نكستيرا مع البيانات الشخصية اللازمة للحسابات وميزات المجتمع.',
        draftNote:
          'مسودة للمراجعة وفق القانون الأساسي التونسي عدد 63 لسنة 2004 المتعلق بحماية المعطيات الشخصية ومتطلبات الهيئة الوطنية لحماية المعطيات الشخصية (INPDP) الحالية. لا تُعد شهادة امتثال أو استشارة قانونية. يجب تأكيد هوية المسؤول عن المعالجة ومدد الاحتفاظ والاستضافة والإجراءات المطلوبة لدى الهيئة قبل الإطلاق.',
        contactLabel: 'أسئلة وطلبات الخصوصية',
        sections: [
          {
            heading: 'البيانات التي نستخدمها وأسباب استخدامها',
            body:
              'تُستخدم بيانات الحساب، مثل الاسم واسم المستخدم والبريد الإلكتروني وتاريخ الميلاد والولاية المختارة، لإنشاء الحساب وإدارته وتطبيق ضوابط العمر وعرض معلومات الملف التي تختارها ودعم الاكتشاف المحلي. تُستخدم المنشورات والتفاعلات والبلاغات ورسائل الدعم لتشغيل ميزات المجتمع والإشراف على الخدمة والرد عليك. وقد تُستخدم سجلات تقنية وأمنية أساسية لحماية الحسابات وتشخيص الأعطال ومنع إساءة الاستخدام.',
          },
          {
            heading: 'الولاية والموقع وظهور المعلومات',
            body:
              'قد تظهر الولاية التي تختارها كمنطقة تقريبية لدعم الاكتشاف المحلي. لا يطلب نموذج التسجيل إحداثيات GPS الدقيقة. لا تضف عنوانًا أو موقعًا دقيقًا إلى منشور عام إلا إذا كنت ترغب في مشاركته. يعتمد ظهور الملف والمحتوى على إعدادات المنتج المتاحة لك.',
          },
          {
            heading: 'المشاركة ونقل البيانات',
            body:
              'قد يعالج البيانات مزودو الخدمات اللازمون لاستضافة نكستيرا وتأمينها وتشغيلها، وقد تُكشف البيانات عندما يوجب القانون ذلك أو لمعالجة مخاوف السلامة والحقوق. قبل الإطلاق، يجب تحديد المزودين ومواقع الاستضافة وأي نقل دولي والضمانات أو التراخيص التي يقتضيها القانون التونسي.',
          },
          {
            heading: 'الاحتفاظ بالبيانات وحقوقك',
            body:
              'يمكنك طلب الاطلاع على بيانات حسابك أو تصحيحها أو حذف حسابك عبر مراسلة support@nextera.tn. قد يستغرق الحذف بعض الوقت، وقد يُحتفظ ببعض المعلومات إذا أوجب القانون ذلك أو لفض نزاع أو لحماية الخدمة. يجب تأكيد جدول الاحتفاظ الفعلي قبل الإطلاق. وقد يحق لك أيضًا الاعتراض أو تقديم شكوى إلى الجهة المختصة، بما فيها الهيئة الوطنية لحماية المعطيات الشخصية (INPDP)، وفق القانون المعمول به.',
          },
          {
            heading: 'الأمان',
            body:
              'ينبغي أن تطبق نكستيرا تدابير حماية تتناسب مع حساسية البيانات ومخاطرها، وأن تحد من وصول الموظفين إليها وتراجع ممارسات الأمان. لا يمكن لأي خدمة عبر الإنترنت ضمان الأمان المطلق. قبل جمع بيانات حقيقية، ينبغي للمشغّل توثيق التدابير التقنية والتنظيمية المطبقة فعليًا وتوفير جهة اتصال لطلبات الخصوصية.',
          },
        ],
      },
    },
  },
}

export function getAuthCopy(locale: Locale): AuthCopy {
  return translations[locale]
}

const createWilayaOptions = (locale: Locale) =>
  TUNISIAN_WILAYAS.map((value, index) => ({
    value,
    label: WILAYA_LABELS[locale][index],
  }))

export const availableWilayas: Record<Locale, { value: string; label: string }[]> = {
  EN: createWilayaOptions('EN'),
  FR: createWilayaOptions('FR'),
  AR: createWilayaOptions('AR'),
}
