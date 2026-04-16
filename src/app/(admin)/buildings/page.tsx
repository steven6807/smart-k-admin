'use client';

import { useState } from 'react';
import { Building2, MapPin, Layers, DoorOpen, Calendar, Waves, Dumbbell, Car, Shield, Cctv, Sofa, UserCheck, X, Clock, Users, CreditCard, AlertTriangle, Phone } from 'lucide-react';
import { useAppStore } from '@/lib/api/store';
import { cn } from '@/lib/utils';
import Dialog from '@/components/ui/dialog';

interface AmenityInfo {
  key: string;
  name: string;
  nameEn: string;
  icon: React.ReactNode;
  color: string;
  bgColor: string;
  location: string;
  hours: string;
  capacity: string;
  fee: string;
  rules: string[];
  contact: string;
}

const amenityDetails: AmenityInfo[] = [
  {
    key: 'pool', name: '수영장', nameEn: 'Swimming Pool',
    icon: <Waves className="w-6 h-6" />, color: 'text-blue-600', bgColor: 'bg-blue-50',
    location: '1층 로비 옆 (야외)',
    hours: '06:00 ~ 21:00 (월요일 휴장 · 정기 수질 점검)',
    capacity: '동시 이용 20명',
    fee: '무료 (입주민 전용)',
    rules: [
      '입장 전 샤워 필수',
      '수영복/수영모 착용 의무',
      '어린이(12세 미만) 보호자 동반 필수',
      '음식물 반입 금지',
      '우천 시 운영 중단',
      '이용 후 타올은 지정 바구니에 반납',
    ],
    contact: '관리사무소 내선 101',
  },
  {
    key: 'gym', name: '피트니스센터', nameEn: 'Fitness Center',
    icon: <Dumbbell className="w-6 h-6" />, color: 'text-orange-600', bgColor: 'bg-orange-50',
    location: '1층 로비 B동',
    hours: '05:00 ~ 23:00 (연중무휴)',
    capacity: '동시 이용 15명',
    fee: '무료 (입주민 전용)',
    rules: [
      '운동화 착용 필수 (슬리퍼 금지)',
      '기구 사용 후 소독 티슈로 닦기',
      '덤벨/바벨 사용 후 제자리 정리',
      '큰 소리로 기합 넣기 자제',
      '개인 타올 지참',
      '이용 후 기구 정리 미이행 시 경고',
    ],
    contact: '관리사무소 내선 102',
  },
  {
    key: 'parking', name: '주차장', nameEn: 'Parking',
    icon: <Car className="w-6 h-6" />, color: 'text-green-600', bgColor: 'bg-green-50',
    location: '지하 1~2층',
    hours: '24시간 (입주민 출입카드)',
    capacity: '세대당 1대 배정 · 방문 차량 10대',
    fee: '세대당 1대 무료 / 추가 ₱2,000/월 / 방문 2시간 무료',
    rules: [
      '배정 구역 외 주차 금지',
      '방문 차량은 앱에서 사전 등록 필수 (5월부터)',
      '장기 미이동 차량(30일+) 관리사무소 통보',
      '이륜차 전용 구역 별도',
      '주차장 내 세차/정비 금지',
      '제한 속도 10km/h',
    ],
    contact: '경비실 내선 100',
  },
  {
    key: 'security', name: '보안 시스템', nameEn: 'Security',
    icon: <Shield className="w-6 h-6" />, color: 'text-red-600', bgColor: 'bg-red-50',
    location: '1층 경비실 + 각 층',
    hours: '24시간 상시 운영',
    capacity: '경비 인원 3교대',
    fee: '관리비 포함',
    rules: [
      '출입카드 분실 시 즉시 관리사무소 신고',
      '외부인 출입 시 경비실 방문자 기록',
      '비상구/방화문 임의 개방 금지',
      '공용 출입구 비밀번호 외부 공유 금지',
      '택배 수령은 1층 무인함 이용',
      '심야(23~06시) 소음 주의',
    ],
    contact: '경비실 내선 100 / 비상 119',
  },
  {
    key: 'cctv', name: 'CCTV', nameEn: 'CCTV System',
    icon: <Cctv className="w-6 h-6" />, color: 'text-gray-600', bgColor: 'bg-gray-50',
    location: '공용부 전역 (로비, 복도, 주차장, 엘리베이터)',
    hours: '24시간 녹화 · 30일 보관',
    capacity: '카메라 48대',
    fee: '관리비 포함',
    rules: [
      '녹화 영상 열람은 관리사무소 신청 (사유 필요)',
      '개인 세대 내부는 촬영하지 않음',
      '카메라 훼손/방해 시 수리비 청구',
      '영상 외부 유출 금지 (개인정보보호법)',
    ],
    contact: '관리사무소 내선 103',
  },
  {
    key: 'lounge', name: '입주민 라운지', nameEn: 'Resident Lounge',
    icon: <Sofa className="w-6 h-6" />, color: 'text-purple-600', bgColor: 'bg-purple-50',
    location: '1층 로비 A동',
    hours: '07:00 ~ 22:00',
    capacity: '좌석 30석 · 미팅룸 2실 (예약제)',
    fee: '라운지 무료 / 미팅룸 ₱500/시간',
    rules: [
      '음식물 반입 가능 (뒷정리 필수)',
      '미팅룸 예약은 입주민 앱에서 신청',
      '단체 행사(10인+)는 3일 전 관리사무소 신청',
      '야간(22시 이후) 라운지 이용 불가',
      '개인 물품 방치 금지',
    ],
    contact: '관리사무소 내선 104',
  },
  {
    key: 'concierge', name: '컨시어지', nameEn: 'Concierge',
    icon: <UserCheck className="w-6 h-6" />, color: 'text-teal-600', bgColor: 'bg-teal-50',
    location: '1층 로비 프론트데스크',
    hours: '08:00 ~ 20:00 (주말 09:00 ~ 18:00)',
    capacity: '담당 2명 상주',
    fee: '무료 (프리미엄 서비스 별도)',
    rules: [
      '택배 수령/발송 대행',
      '클리닝/세탁 서비스 연결',
      '식당/교통 예약 지원',
      '긴급 상황 시 응급 서비스 연락',
      '통역 서비스 (한국어/영어/필리핀어)',
      '민원 접수 및 전달',
    ],
    contact: '프론트데스크 내선 100 / 카카오톡 @aperito',
  },
];

export default function BuildingsPage() {
  const buildings = useAppStore(s => s.buildings);
  const units = useAppStore(s => s.units);
  const [selectedAmenity, setSelectedAmenity] = useState<AmenityInfo | null>(null);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">건물 관리</h1>
        <p className="text-sm text-muted-foreground mt-1">등록된 건물 목록 및 상세 정보</p>
      </div>

      <div className="grid grid-cols-1 gap-6">
        {buildings.map(building => {
          const buildingUnits = units.filter(u => u.building_id === building.id);
          const occupied = buildingUnits.filter(u => u.status === 'occupied').length;
          const vacant = buildingUnits.filter(u => u.status === 'vacant').length;
          const maintenance = buildingUnits.filter(u => u.status === 'maintenance').length;
          const rate = buildingUnits.length > 0 ? Math.round((occupied / buildingUnits.length) * 100) : 0;

          return (
            <div key={building.id} className="bg-white rounded-xl border border-border overflow-hidden">
              <div className="bg-primary/5 px-6 py-4 border-b border-border">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                      <Building2 className="w-6 h-6 text-primary" />
                    </div>
                    <div>
                      <h2 className="text-lg font-bold">{building.name}</h2>
                      <div className="flex items-center gap-1 text-sm text-muted-foreground">
                        <MapPin className="w-3 h-3" />{building.zone}
                      </div>
                    </div>
                  </div>
                  <span className={cn('px-3 py-1 rounded-full text-xs font-medium', building.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700')}>
                    {building.status === 'active' ? '운영중' : '비활성'}
                  </span>
                </div>
              </div>

              <div className="p-6">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
                  <StatItem icon={<Layers className="w-4 h-4" />} label="총 층수" value={`${building.total_floors}층`} />
                  <StatItem icon={<DoorOpen className="w-4 h-4" />} label="총 호실" value={`${building.total_units}실`} />
                  <StatItem icon={<Calendar className="w-4 h-4" />} label="준공년도" value={`${building.build_year}년`} />
                  <StatItem icon={<Building2 className="w-4 h-4" />} label="입주율" value={`${rate}%`} />
                </div>

                <div className="flex flex-wrap gap-3 mb-6">
                  <span className="flex items-center gap-1.5 text-sm"><span className="w-3 h-3 rounded-full bg-green-500" /> 입주 {occupied}</span>
                  <span className="flex items-center gap-1.5 text-sm"><span className="w-3 h-3 rounded-full bg-red-500" /> 공실 {vacant}</span>
                  <span className="flex items-center gap-1.5 text-sm"><span className="w-3 h-3 rounded-full bg-gray-400" /> 유지보수 {maintenance}</span>
                </div>

                {/* Amenities - Clickable Cards */}
                <h3 className="text-sm font-semibold text-foreground mb-3">편의시설 (클릭하여 상세 보기)</h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
                  {amenityDetails.filter(a => building.amenities?.[a.key]).map(amenity => (
                    <button
                      key={amenity.key}
                      onClick={() => setSelectedAmenity(amenity)}
                      className={cn('flex flex-col items-center gap-1.5 p-3 rounded-xl border border-border hover:shadow-md transition-all cursor-pointer', amenity.bgColor)}
                    >
                      <div className={amenity.color}>{amenity.icon}</div>
                      <span className="text-xs font-semibold text-foreground">{amenity.name}</span>
                      <span className="text-[10px] text-muted-foreground">{amenity.nameEn}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Amenity Detail Modal */}
      {selectedAmenity && (
        <Dialog open={!!selectedAmenity} onClose={() => setSelectedAmenity(null)}
          title={`${selectedAmenity.name} (${selectedAmenity.nameEn})`} size="lg">
          <div className="space-y-5">
            {/* Header Card */}
            <div className={cn('flex items-center gap-4 p-4 rounded-xl', selectedAmenity.bgColor)}>
              <div className={cn('w-14 h-14 rounded-xl flex items-center justify-center bg-white/80', selectedAmenity.color)}>
                {selectedAmenity.icon}
              </div>
              <div>
                <h3 className="text-lg font-bold">{selectedAmenity.name}</h3>
                <p className="text-sm text-muted-foreground">{selectedAmenity.nameEn} · Aperito Tower</p>
              </div>
            </div>

            {/* Info Grid */}
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-muted/50 rounded-lg p-3">
                <div className="flex items-center gap-2 mb-1">
                  <MapPin className="w-3.5 h-3.5 text-muted-foreground" />
                  <span className="text-xs text-muted-foreground font-medium">위치</span>
                </div>
                <p className="text-sm font-medium">{selectedAmenity.location}</p>
              </div>
              <div className="bg-muted/50 rounded-lg p-3">
                <div className="flex items-center gap-2 mb-1">
                  <Clock className="w-3.5 h-3.5 text-muted-foreground" />
                  <span className="text-xs text-muted-foreground font-medium">운영시간</span>
                </div>
                <p className="text-sm font-medium">{selectedAmenity.hours}</p>
              </div>
              <div className="bg-muted/50 rounded-lg p-3">
                <div className="flex items-center gap-2 mb-1">
                  <Users className="w-3.5 h-3.5 text-muted-foreground" />
                  <span className="text-xs text-muted-foreground font-medium">수용 인원</span>
                </div>
                <p className="text-sm font-medium">{selectedAmenity.capacity}</p>
              </div>
              <div className="bg-muted/50 rounded-lg p-3">
                <div className="flex items-center gap-2 mb-1">
                  <CreditCard className="w-3.5 h-3.5 text-muted-foreground" />
                  <span className="text-xs text-muted-foreground font-medium">이용료</span>
                </div>
                <p className="text-sm font-medium">{selectedAmenity.fee}</p>
              </div>
            </div>

            {/* Rules */}
            <div>
              <h4 className="text-sm font-semibold mb-2 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-yellow-500" /> 이용 규정
              </h4>
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 space-y-1.5">
                {selectedAmenity.rules.map((rule, i) => (
                  <div key={i} className="flex items-start gap-2 text-sm">
                    <span className="text-yellow-500 mt-0.5">•</span>
                    <span className="text-foreground">{rule}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Contact */}
            <div className="flex items-center gap-3 p-3 bg-primary/5 rounded-lg">
              <Phone className="w-4 h-4 text-primary" />
              <div>
                <span className="text-xs text-muted-foreground">문의</span>
                <p className="text-sm font-medium">{selectedAmenity.contact}</p>
              </div>
            </div>
          </div>
        </Dialog>
      )}
    </div>
  );
}

function StatItem({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-2">
      <div className="text-muted-foreground">{icon}</div>
      <div>
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-sm font-semibold">{value}</p>
      </div>
    </div>
  );
}
