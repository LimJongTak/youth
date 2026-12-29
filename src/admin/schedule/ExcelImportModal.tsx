import { useRef, useState, type DragEvent } from "react";
import { cohortName, type Cohort } from "../../types/cohort";
import type { ScheduleEvent, ScheduleEventDraft } from "../../types/schedule";
import {
	downloadScheduleTemplate,
	parseScheduleExcel,
	type ParsedScheduleImport,
} from "../../lib/scheduleExcel";
import { Modal } from "../ui/Modal";
import { useFeedback } from "../ui/feedback";
import ui from "../ui/ui.module.scss";
import styles from "./ExcelImportModal.module.scss";

interface ExcelImportModalProps {
	cohort: Cohort;
	/** 이 과정에 이미 등록된 일정 — 같은 일정이 두 번 들어가지 않게 비교한다. */
	existing: ScheduleEvent[];
	onImport: (drafts: ScheduleEventDraft[]) => Promise<void>;
	onClose: () => void;
}

function identity(e: ScheduleEventDraft): string {
	return [e.title, e.startDate, e.endDate, e.startTime ?? "", e.endTime ?? ""].join("\u0000");
}

/** 양식 받기 → 작성 → 올리기 → 미리보기 확인 순서로 안내하는 엑셀 등록 창.
 * 파일을 올려도 바로 저장하지 않고, 확인 후 등록을 눌러야 저장된다. */
export function ExcelImportModal({ cohort, existing, onImport, onClose }: ExcelImportModalProps) {
	const { toast } = useFeedback();
	const inputRef = useRef<HTMLInputElement>(null);
	const [preview, setPreview] = useState<(ParsedScheduleImport & { fileName: string }) | null>(null);
	const [skipDuplicates, setSkipDuplicates] = useState(true);
	const [busy, setBusy] = useState(false);
	const [dragOver, setDragOver] = useState(false);

	const existingKeys = new Set(existing.map(identity));
	const duplicateCount = preview?.drafts.filter((d) => existingKeys.has(identity(d))).length ?? 0;
	const drafts = (preview?.drafts ?? []).filter(
		(d) => !skipDuplicates || !existingKeys.has(identity(d)),
	);

	async function readFile(file: File | undefined) {
		if (!file) return;
		if (!/\.xlsx?$/i.test(file.name)) {
			toast("엑셀 파일(.xlsx, .xls)만 올릴 수 있어요.", "error");
			return;
		}
		try {
			setPreview({ ...(await parseScheduleExcel(file, cohort.id)), fileName: file.name });
		} catch (error) {
			console.error(error);
			toast("파일을 읽지 못했어요. 양식에 맞게 작성한 엑셀 파일인지 확인해주세요.", "error");
		}
	}

	async function submit() {
		setBusy(true);
		try {
			await onImport(drafts);
		} catch (error) {
			console.error(error);
			toast("일정을 등록하지 못했어요. 인터넷 연결과 로그인 상태를 확인해주세요.", "error");
			setBusy(false);
		}
	}

	function handleDrop(event: DragEvent) {
		event.preventDefault();
		setDragOver(false);
		readFile(event.dataTransfer.files[0]);
	}

	return (
		<Modal title="엑셀로 한 번에 등록" onClose={() => !busy && onClose()}>
			<div className={ui.stack}>
				<p className={ui.hint}>
					<strong>{cohortName(cohort)}</strong>에 일정을 추가해요. 이미 등록된 일정은 지워지지 않아요.
				</p>

				{!preview ? (
					<ol className={styles.steps}>
						<li>
							<strong>양식 내려받기</strong>
							<p>예시가 들어 있는 엑셀 파일이에요. 예시 줄은 지우고 사용하세요.</p>
							<button
								type="button"
								className={ui.btn}
								onClick={() => downloadScheduleTemplate(cohortName(cohort))}
							>
								<i className="fas fa-download" aria-hidden="true" />
								양식 내려받기
							</button>
						</li>
						<li>
							<strong>일정 적기</strong>
							<p>
								제목과 시작일은 꼭 필요해요. 같은 수업이 여러 날이면 시작일 칸에 날짜를 쉼표로 이어
								적으면 돼요.
							</p>
						</li>
						<li>
							<strong>작성한 파일 올리기</strong>
							<div
								className={`${styles.drop} ${dragOver ? styles.dropActive : ""}`}
								onDragOver={(e) => {
									e.preventDefault();
									setDragOver(true);
								}}
								onDragLeave={() => setDragOver(false)}
								onDrop={handleDrop}
							>
								<button
									type="button"
									className={`${ui.btn} ${ui.primary}`}
									onClick={() => inputRef.current?.click()}
								>
									<i className="fas fa-upload" aria-hidden="true" />
									파일 선택
								</button>
								<span>또는 여기로 파일을 끌어다 놓으세요</span>
							</div>
							<input
								ref={inputRef}
								type="file"
								accept=".xlsx,.xls"
								hidden
								onChange={(e) => {
									const file = e.target.files?.[0];
									e.target.value = "";
									readFile(file);
								}}
							/>
						</li>
					</ol>
				) : (
					<>
						<p className={styles.summary}>
							<strong>{drafts.length}개</strong> 일정을 등록할 수 있어요
							<span>{preview.fileName}</span>
						</p>

						{preview.errors.length > 0 && (
							<div className={ui.notice}>
								<i className="fas fa-exclamation-triangle" aria-hidden="true" />
								<div>
									아래 줄은 등록되지 않아요. 파일을 고쳐서 다시 올릴 수 있어요.
									<ul className={styles.errors}>
										{preview.errors.map((err) => (
											<li key={err}>{err}</li>
										))}
									</ul>
								</div>
							</div>
						)}

						{duplicateCount > 0 && (
							<label className={styles.duplicate}>
								<input
									type="checkbox"
									checked={skipDuplicates}
									onChange={(e) => setSkipDuplicates(e.target.checked)}
								/>
								이미 등록된 일정 {duplicateCount}개는 빼고 등록하기
							</label>
						)}

						{drafts.length > 0 && (
							<ul className={styles.preview}>
								{drafts.map((d, i) => (
									<li key={i}>
										<span className={styles.dot} style={{ background: d.color || undefined }} />
										<span className={styles.when}>
											{d.startDate}
											{d.endDate !== d.startDate ? ` ~ ${d.endDate}` : ""}
											<small>
												{d.startTime ? `${d.startTime}${d.endTime ? ` - ${d.endTime}` : ""}` : "종일"}
											</small>
										</span>
										<span>
											<strong>{d.title}</strong>
											<small>{[d.location, d.instructor].filter(Boolean).join(" · ")}</small>
										</span>
									</li>
								))}
							</ul>
						)}

						<div className={ui.actions}>
							<button type="button" className={ui.btn} disabled={busy} onClick={() => setPreview(null)}>
								다른 파일 올리기
							</button>
							<button
								type="button"
								className={`${ui.btn} ${ui.primary}`}
								disabled={drafts.length === 0 || busy}
								onClick={submit}
							>
								{busy ? "등록 중..." : `${drafts.length}개 등록`}
							</button>
						</div>
					</>
				)}
			</div>
		</Modal>
	);
}
