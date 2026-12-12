/**
 * KONFIGURASI UNDANGAN DIGITAL
 * Data Pernikahan: Cantika Tresna Dewi (Caca) & Muhamad Iqbal Al-Ihsan (Iqbal)
 */

window.INVITATION_CONFIG = {
  // Nama panggilan mempelai
  couple: {
    brideShort: "Caca",
    groomShort: "Iqbal",
    displayOrder: "bride-first",
    heroSubtitleHidden: "The Wedding Invitation",
    weddingDateDisplay: "26 • 12 • 26",
  },

  // Profil Mempelai Wanita
  bride: {
    fullName: "Cantika Tresna Dewi, S.I.Kom",
    childOrder: "Putri ke empat dari empat bersaudara",
    parents: "Bapak H. Mujib Kosasih & Ibu Euis Kurnianingsih",
    whatsapp: "085320392755",
    whatsappLink: "https://wa.me/6285320392755",
    instagram: "@cantikatd",
    instagramUrl: "https://instagram.com/cantikatd",
    photo: "assets/mempelai wanita.jpeg",
  },

  // Profil Mempelai Pria
  groom: {
    fullName: "Muhamad Iqbal Al Ihsan, S.H",
    childOrder: "Putra ke dua dari tiga bersaudara",
    parents: "Bapak H. Sutari & Ibu Hj. Dra. Lilis Suryani",
    whatsapp: "+62 821-2936-4713",
    whatsappLink: "https://wa.me/6282129364713",
    instagram: "@miqballa",
    instagramUrl: "https://instagram.com/miqballa",
    photo: "assets/mempelai pria.jpeg",
  },

  // Media Latar & Musik
  media: {
    backgroundVideo: "assets/video latar.mp4",
    backgroundFallbackImage: "assets/foto 17.jpeg",
    closingPhoto: "assets/foto 11.jpeg",
    // Taruh file MP3 (misal: The Beatles - Here, There and Everywhere / I Will)
    // di folder ini lalu isi path-nya, contoh: "assets/music.mp3"
    backgroundMusic: "The Beatles - Here, There and Everywhere.mp3",
    musicTitleHint: "The Beatles - Here, There and Everywhere / I Will",
  },

  // Ayat / Kutipan
  quote: {
    text: "Dan di antara tanda-tanda (kebesaran)-Nya ialah Dia menciptakan pasangan-pasangan untukmu dari jenismu sendiri, agar kamu cenderung dan merasa tenteram kepadanya, dan Dia menjadikan di antaramu rasa kasih dan sayang. Sungguh, pada yang demikian itu benar-benar terdapat tanda-tanda (kebesaran Allah) bagi kaum yang berpikir.",
    source: "(QS. Ar-Rum: 21)",
  },

  // Fitur Unik Pembuka Waktu Acara (pengganti Countdown)
  eventReveal: {
    promptTitle: "Waktu Acara",
    promptText:
      "Penasaran kapan momen bahagia kami berlangsung? Klik tombol di bawah ini untuk membuka detail waktu Akad & Resepsi.",
    buttonText: "Buka Waktu Acara",
    unlockedText: "Waktu acara telah dibuka! Silakan gulir ke bawah untuk melihat detail Akad & Resepsi.",
    lockedNotice:
      "Waktu acara masih tersembunyi. Klik tombol di atas terlebih dahulu untuk mengetahui jadwal Akad & Resepsi.",
  },

  // Jadwal Acara
  events: {
    akad: {
      title: "Akad Nikah",
      dayName: "Sabtu",
      dayNumber: "26",
      monthYear: "Desember 2026",
      time: "Pukul : 09.00 WIB - Selesai",
      venue: "Al-Mumtaz Islamic Centre",
      address: "Jalan Raya Banjaran - Cimaung, Kab. Bandung, Jawa Barat",
      mapsUrl: "https://maps.app.goo.gl/LbGiQTJufBujMj9t8",
    },
    resepsi: {
      title: "Resepsi Pernikahan",
      dayName: "Sabtu",
      dayNumber: "26",
      monthYear: "Desember 2026",
      time: "Pukul : 11.00 s.d 15.00 WIB",
      venue: "Al-Mumtaz Islamic Centre",
      address: "Jalan Raya Banjaran - Cimaung, Kab. Bandung, Jawa Barat",
      mapsUrl: "https://maps.app.goo.gl/LbGiQTJufBujMj9t8",
    },
  },

  // Dresscode
  dresscode: {
    title: "Dresscode",
    colors: [
      { name: "Maroon", hex: "#6E0B14" },
      { name: "Pink", hex: "#F2B8C6" },
      { name: "White", hex: "#FFFFFF" },
      { name: "Cream", hex: "#EFE4D2" },
    ],
    label: "Maroon, Pink, White, Cream",
    description:
      "Kepada Bapak/Ibu/Saudara/i yang kami hormati, yang akan menghadiri acara kami mohon berkenan untuk mengenakan busana sesuai warna rekomendasi.",
  },

  // Live Streaming (Opsional - ubah enabled: true jika link sudah tersedia)
  liveStreaming: {
    enabled: false,
    title: "Live Streaming",
    description:
      "Kepada Bapak/Ibu/Saudara/i yang ingin menyaksikan rangkaian acara pernikahan kami secara virtual dapat melalui link berikut ini :",
    buttonText: "Klik disini",
    url: "",
  },

  // Our Love Story (Opsional - ubah enabled: true jika cerita sudah siap)
  loveStory: {
    enabled: false,
    items: [],
  },

  // Galeri Momen (16 foto -> pas 4x4)
  gallery: [
    { src: "assets/foto 2.jpeg", caption: "Caca & Iqbal — Moment 1" },
    { src: "assets/foto baru 1.jpeg", caption: "Caca & Iqbal — Moment 2" },
    { src: "assets/foto 4.jpeg", caption: "Caca & Iqbal — Moment 3" },
    { src: "assets/foto 5.jpeg", caption: "Caca & Iqbal — Moment 4" },
    { src: "assets/foto baru 2.jpeg", caption: "Caca & Iqbal — Moment 5" },
    { src: "assets/foto 7.jpeg", caption: "Caca & Iqbal — Moment 6" },
    { src: "assets/foto 8.jpeg", caption: "Caca & Iqbal — Moment 7" },
    { src: "assets/foto 9.jpeg", caption: "Caca & Iqbal — Moment 8" },
    { src: "assets/foto 10.jpeg", caption: "Caca & Iqbal — Moment 9" },
    { src: "assets/foto baru 3.jpeg", caption: "Caca & Iqbal — Moment 10" },
    { src: "assets/foto baru 4.jpeg", caption: "Caca & Iqbal — Moment 11" },
    { src: "assets/foto 13.jpeg", caption: "Caca & Iqbal — Moment 12" },
    { src: "assets/foto 15.jpeg", caption: "Caca & Iqbal — Moment 13" },
    { src: "assets/foto 16.jpeg", caption: "Caca & Iqbal — Moment 14" },
    { src: "assets/foto 18.jpeg", caption: "Caca & Iqbal — Moment 15" },
    { src: "assets/foto 19.jpeg", caption: "Caca & Iqbal — Moment 16" },
  ],

  // Wedding Gift / Amplop Digital
  gift: {
    intro:
      "Tanpa mengurangi rasa hormat, kepada Bapak/Ibu/Saudara/i yang ingin memberikan tanda kasih kepada kedua mempelai dapat melalui rekening berikut :",
    accounts: [
      {
        bank: "BCA",
        number: "3790410776",
        holder: "Cantika Tresna Dewi",
      },
      {
        bank: "BNI",
        number: "2151785480",
        holder: "Muhamad Iqbal Al Ihsan",
      },
      {
        bank: "DANA",
        number: "+62 821-2936-4713",
        copyValue: "082129364713",
        holder: "Muhamad Iqbal",
      },
    ],
    shippingAddress: "TREDC.ADV Rent Outdoor Gear, Jl. Babakan Ciapus, Banjaran, Bandung",
  },

  // RSVP & Kontak WhatsApp
  rsvp: {
    deadlineText: "Mohon konfirmasi kehadiran sebelum 23 Desember 2026.",
    apiEndpoint: "/api/rsvp",
  },

  // Penutup
  closing: {
    message: "Atas kehadiran dan doa restunya, kami mengucapkan terima kasih.",
    signature: "Terima Kasih.",
    credit: "Made With Love • Caca & Iqbal",
  },
};
