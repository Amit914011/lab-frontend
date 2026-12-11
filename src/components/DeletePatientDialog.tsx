'use client';

import { useEffect, useState } from 'react';
import { patientService, DeletePreview } from '@/services/patient.service';
import { useFlash } from '@/context/FlashContext';
import { ConfirmDialog, Spinner } from './ui';

// Admin only. Shows exactly what will disappear with the patient before anything is deleted.
export default function DeletePatientDialog({ patient, onClose, onDeleted }: { patient: { _id: string; name: string; patientId: string } | null; onClose: () => void; onDeleted: () => void }) {
  const flash = useFlash();
  const [preview, setPreview] = useState<DeletePreview | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setPreview(null);
    if (patient) patientService.deletePreview(patient._id).then(setPreview).catch((e) => flash.fail(e.message));
  }, [patient, flash]);

  const run = async () => {
    if (!patient) return;
    setBusy(true);
    try {
      await patientService.remove(patient._id);
      flash.ok(`${patient.name} and all related records were deleted`);
      onDeleted();
      onClose();
    } catch (e) {
      flash.fail((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <ConfirmDialog open={!!patient} onClose={onClose} title="Delete patient permanently" confirmLabel="Delete everything" requireText={patient?.patientId} loading={busy} onConfirm={run}>
      <p><span className="font-semibold text-ink">{patient?.name}</span> will be deleted together with every record linked to them. This cannot be undone.</p>
      {!preview ? (
        <div className="mt-3 flex items-center gap-2 text-muted"><Spinner className="h-4 w-4" /> Checking what is linked...</div>
      ) : (
        <ul className="mt-3 space-y-1.5 rounded-xl bg-blood-50/70 p-3 text-[13px] text-ink">
          <li><span className="num font-bold">{preview.orders}</span> orders with all test results and reports</li>
          <li><span className="num font-bold">{preview.payments}</span> payment records</li>
          <li><span className="num font-bold">{preview.files}</span> uploaded report files</li>
          <li><span className="num font-bold">{preview.appointments}</span> appointments</li>
          {preview.loginAccount && <li>Their patient portal login</li>}
        </ul>
      )}
    </ConfirmDialog>
  );
}
