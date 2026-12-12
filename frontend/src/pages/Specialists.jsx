import React, { useState } from 'react';
import { Search, Clock, CheckCircle2, ShieldCheck, Building2, Video, Send, Star, Stethoscope } from 'lucide-react';
import confetti from 'canvas-confetti';

const SPECIALISTS = [
  {
    id: 1,
    name: 'Dr. Ananya Sharma, MD, DNB (Retina)',
    role: 'Senior Vitreoretinal Surgeon & Tele-Retina Consultant',
    hospital: 'AIIMS Apex Tele-Retina Hub',
    city: 'New Delhi',
    state: 'Delhi',
    specialty: 'VITREORETINAL',
    experience: '16 Years',
    rating: 4.9,
    availability: 'Mon - Fri • Next Slot: Today 3:30 PM',
    languages: 'English, Hindi'
  },
  {
    id: 2,
    name: 'Dr. Vikramaditya Kulkarni, MS, FVRS',
    role: 'Consultant Medical Retina & Diabetic Macular Edema Expert',
    hospital: 'KEM Hospital & Tele-Ophthalmology Center',
    city: 'Pune',
    state: 'Maharashtra',
    specialty: 'DME_ANTI_VEGF',
    experience: '14 Years',
    rating: 4.8,
    availability: 'Mon, Wed, Fri • Next Slot: Tomorrow 11:00 AM',
    languages: 'English, Marathi, Hindi'
  },
  {
    id: 3,
    name: 'Dr. Priya Sundaram, MD, FRCS (Glasg)',
    role: 'Chief of Vitreoretinal Laser & Proliferative DR Clinic',
    hospital: 'Sankara Eye Hospital',
    city: 'Bengaluru',
    state: 'Karnataka',
    specialty: 'PDR_LASER',
    experience: '19 Years',
    rating: 5.0,
    availability: 'Daily 10 AM - 4 PM • Urgent On-Call',
    languages: 'English, Kannada, Tamil, Hindi'
  },
  {
    id: 4,
    name: 'Dr. Rajeshwar Patel, MS (Ophth), DNB',
    role: 'Associate Professor & Retina Specialist',
    hospital: 'Sir Sunderlal Hospital, IMS-BHU',
    city: 'Varanasi',
    state: 'Uttar Pradesh',
    specialty: 'VITREORETINAL',
    experience: '12 Years',
    rating: 4.7,
    availability: 'Tue, Thu, Sat • Next Slot: Today 5:00 PM',
    languages: 'English, Hindi, Bhojpuri'
  },
  {
    id: 5,
    name: 'Dr. Meenakshi Sundaram, MS, Glaucoma Fellow',
    role: 'Glaucoma & Optic Nerve Specialist',
    hospital: 'Aravind Eye Care System',
    city: 'Madurai',
    state: 'Tamil Nadu',
    specialty: 'GLAUCOMA',
    experience: '15 Years',
    rating: 4.9,
    availability: 'Daily • Tele-Ophthal Ready',
    languages: 'English, Tamil, Hindi'
  }
];

export default function Specialists({ hospital }) {
  const [selectedSpecialty, setSelectedSpecialty] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [bookingSuccess, setBookingSuccess] = useState(null);

  const filteredSpecialists = SPECIALISTS.filter(s => {
    const q = searchQuery.toLowerCase();
    const matchesSearch = s.name.toLowerCase().includes(q) || s.hospital.toLowerCase().includes(q) || s.city.toLowerCase().includes(q);
    if (!matchesSearch) return false;
    return selectedSpecialty === 'ALL' || s.specialty === selectedSpecialty;
  });

  const handleBookTeleConsult = (specialist) => {
    setBookingSuccess(`Tele-consultation referral dispatch initiated with ${specialist.name} at ${specialist.hospital}. Encrypted fundus telemetry & ABHA clinical records shared securely.`);
    confetti({ particleCount: 80, spread: 70, origin: { y: 0.6 } });
    setTimeout(() => setBookingSuccess(null), 6000);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white/90 backdrop-blur-xl p-6 rounded-3xl border border-slate-200/90 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <div className="w-7 h-7 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <Stethoscope className="w-4 h-4" />
            </div>
            <span className="text-[10px] font-extrabold bg-emerald-50 text-emerald-800 border border-emerald-200 px-2.5 py-0.5 rounded-full uppercase tracking-wider">
              ABDM Tele-Referral Grid
            </span>
          </div>
          <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Tele-Retina Specialist Directory & Vitreoretinal Referral Network
          </h2>
          <p className="text-xs text-slate-600 mt-1 max-w-2xl leading-relaxed">
            Connect Primary Health Centres and district screening hubs with tertiary vitreoretinal surgeons, DME laser specialists, and emergency anti-VEGF centers.
          </p>
        </div>

        <div className="bg-slate-50/90 px-4 py-2.5 rounded-2xl border border-slate-200/90 shrink-0">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Referring Institutional Node</span>
          <span className="text-xs font-extrabold text-[#005eb8] font-mono">
            {hospital?.name || hospital?.hospital_id || 'AIIMS Apex Tele-Retina Hub'}
          </span>
        </div>
      </div>

      {bookingSuccess && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-bold flex items-center gap-3 shadow-sm animate-scaleIn">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{bookingSuccess}</span>
        </div>
      )}

      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white/90 backdrop-blur-xl p-4 rounded-3xl border border-slate-200/90 shadow-xs">
        <div className="relative w-full sm:w-96">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by Specialist Name, Hospital, or City..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-50 text-xs text-slate-900 pl-9 pr-4 py-2.5 rounded-2xl border border-slate-200 focus:outline-none focus:border-[#005eb8] focus:bg-white font-medium transition-all"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0 text-xs">
          {[
            { id: 'ALL', label: 'All Specialists' },
            { id: 'VITREORETINAL', label: 'Vitreoretinal Surgery' },
            { id: 'DME_ANTI_VEGF', label: 'DME & Anti-VEGF' },
            { id: 'PDR_LASER', label: 'Emergency PDR Laser' },
            { id: 'GLAUCOMA', label: 'Glaucoma & CDR' }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setSelectedSpecialty(tab.id)}
              className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition-all cursor-pointer ${
                selectedSpecialty === tab.id ? 'bg-gradient-to-r from-[#005eb8] to-[#003087] text-white shadow-sm' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {filteredSpecialists.map((doc) => {
          const initials = doc.name.replace('Dr. ', '').split(' ').map(n => n[0]).join('').slice(0, 2);
          return (
            <div key={doc.id} className="bg-white p-6 rounded-3xl border border-slate-200/90 shadow-xs hover:shadow-lg hover:border-blue-300 transition-all flex flex-col justify-between space-y-4 group">
              <div className="space-y-3.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-blue-100 to-sky-200 text-[#005eb8] font-extrabold text-sm flex items-center justify-center shrink-0">
                      {initials}
                    </div>
                    <div>
                      <h3 className="font-extrabold text-slate-900 text-base flex items-center gap-1.5 leading-snug">
                        <span>{doc.name}</span>
                        <ShieldCheck className="w-4 h-4 text-[#005eb8]" />
                      </h3>
                      <p className="text-xs text-[#005eb8] font-bold mt-0.5">{doc.role}</p>
                      <p className="text-xs text-slate-500 flex items-center gap-1 mt-1 font-medium">
                        <Building2 className="w-3.5 h-3.5 text-slate-400" />
                        <span>{doc.hospital} • {doc.city}, {doc.state}</span>
                      </p>
                    </div>
                  </div>

                  <span className="text-xs font-mono font-extrabold px-2.5 py-1 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 shrink-0 flex items-center gap-1">
                    <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                    <span>{doc.rating}</span>
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs p-3 rounded-2xl bg-slate-50/80 border border-slate-200/80">
                  <div>
                    <span className="text-slate-400 block text-[10px] font-bold uppercase tracking-wider">Clinical Experience</span>
                    <strong className="text-slate-900 font-bold">{doc.experience}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] font-bold uppercase tracking-wider">Languages</span>
                    <span className="text-slate-800 font-semibold truncate block">{doc.languages}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-xs text-emerald-800 bg-emerald-50/80 p-2.5 rounded-xl border border-emerald-200/80 font-medium">
                  <Clock className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>{doc.availability}</span>
                </div>
              </div>

              <div className="flex items-center gap-2.5 pt-3 border-t border-slate-100 text-xs">
                <button
                  onClick={() => handleBookTeleConsult(doc)}
                  className="flex-1 flex items-center justify-center gap-1.5 bg-gradient-to-r from-[#005eb8] to-[#003087] text-white font-extrabold py-2.5 px-3 rounded-xl transition-all cursor-pointer shadow-sm"
                >
                  <Video className="w-3.5 h-3.5" />
                  <span>Book Tele-Consult</span>
                </button>
                <button
                  onClick={() => handleBookTeleConsult(doc)}
                  className="flex items-center gap-1 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold py-2.5 px-3 rounded-xl transition-colors cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Urgent Triage</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

