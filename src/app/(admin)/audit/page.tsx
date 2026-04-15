'use client';

import { History, Filter } from 'lucide-react';
import { useAppStore } from '@/lib/api/store';
import { cn } from '@/lib/utils';
import { useState } from 'react';

const actionLabels: Record<string, string> = { create: '생성', update: '수정', delete: '삭제', login: '로그인', logout: '로그아웃', confirm: '확인', terminate: '해지', renew: '갱신' };
const entityLabels: Record<string, string> = { unit: '호실', lease: '임대차', payment: '납부', maintenance: '유지보수', inspection: '점검', notice: '공지', parking: '주차', auth: '인증' };
const actionColors: Record<string, string> = { create: 'bg-green-100 text-green-700', update: 'bg-blue-100 text-blue-700', delete: 'bg-red-100 text-red-700', login: 'bg-purple-100 text-purple-700', confirm: 'bg-green-100 text-green-700', terminate: 'bg-red-100 text-red-700', renew: 'bg-blue-100 text-blue-700' };

export default function AuditPage() {
  const auditLogs = useAppStore(s => s.auditLogs);
  const [entityFilter, setEntityFilter] = useState('all');

  const filtered = auditLogs.filter(l => entityFilter === 'all' || l.entity_type === entityFilter);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">감사 추적</h1>
        <p className="text-sm text-muted-foreground mt-1">모든 관리 행위 변경 이력 (Audit Trail) · {auditLogs.length}건</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {['all', 'unit', 'lease', 'payment', 'maintenance', 'notice', 'parking', 'auth'].map(e => (
          <button key={e} onClick={() => setEntityFilter(e)}
            className={cn('px-3 py-1.5 text-xs rounded-lg', entityFilter === e ? 'bg-primary text-white' : 'bg-muted text-muted-foreground')}>
            {e === 'all' ? '전체' : entityLabels[e] || e}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-border p-12 text-center">
          <History className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
          <p className="text-sm text-muted-foreground">아직 기록된 변경 이력이 없습니다.</p>
          <p className="text-xs text-muted-foreground mt-1">데이터를 생성/수정/삭제하면 여기에 기록됩니다.</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">시간</th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">사용자</th>
                  <th className="text-center px-4 py-3 font-medium text-muted-foreground">행위</th>
                  <th className="text-center px-4 py-3 font-medium text-muted-foreground">대상</th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">설명</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(log => (
                  <tr key={log.id} className="border-t border-border hover:bg-muted/30">
                    <td className="px-4 py-2.5 text-xs text-muted-foreground whitespace-nowrap">
                      {new Date(log.created_at).toLocaleString('ko-KR', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })}
                    </td>
                    <td className="px-4 py-2.5">
                      <span className="font-medium">{log.user_name}</span>
                      <span className="text-xs text-muted-foreground ml-1">({log.user_role})</span>
                    </td>
                    <td className="px-4 py-2.5 text-center">
                      <span className={cn('px-2 py-0.5 rounded text-xs font-medium', actionColors[log.action] || 'bg-gray-100 text-gray-700')}>
                        {actionLabels[log.action] || log.action}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-center">
                      <span className="px-2 py-0.5 bg-muted rounded text-xs">{entityLabels[log.entity_type] || log.entity_type}</span>
                    </td>
                    <td className="px-4 py-2.5 text-muted-foreground">{log.description}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
