import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { FeedbackContext, type ConfirmOptions, type Feedback } from "./feedback";
import { Modal } from "./Modal";
import ui from "./ui.module.scss";

interface ToastState {
	id: number;
	message: string;
	kind: "success" | "error";
}

interface ConfirmState extends ConfirmOptions {
	resolve: (ok: boolean) => void;
}

export function FeedbackProvider({ children }: { children: ReactNode }) {
	const [toastState, setToastState] = useState<ToastState | null>(null);
	const [confirmState, setConfirmState] = useState<ConfirmState | null>(null);
	const dirtyKeys = useRef(new Set<string>());
	const toastRef = useRef<HTMLDivElement>(null);

	const toast = useCallback<Feedback["toast"]>((message, kind = "success") => {
		setToastState({ id: Date.now(), message, kind });
	}, []);

	const confirm = useCallback<Feedback["confirm"]>(
		(options) => new Promise((resolve) => setConfirmState({ ...options, resolve })),
		[],
	);

	const setDirty = useCallback<Feedback["setDirty"]>((key, dirty) => {
		if (dirty) dirtyKeys.current.add(key);
		else dirtyKeys.current.delete(key);
	}, []);

	const confirmLeave = useCallback(async () => {
		if (dirtyKeys.current.size === 0) return true;
		return confirm({
			title: "저장하지 않은 내용이 있어요",
			message: "지금 나가면 수정한 내용이 사라집니다. 그래도 나갈까요?",
			confirmLabel: "저장 안 하고 나가기",
			cancelLabel: "계속 편집",
			danger: true,
		});
	}, [confirm]);

	useEffect(() => {
		function warn(event: BeforeUnloadEvent) {
			if (dirtyKeys.current.size > 0) event.preventDefault();
		}
		window.addEventListener("beforeunload", warn);
		return () => window.removeEventListener("beforeunload", warn);
	}, []);

	// 열려 있는 모달(top layer)보다도 위에 보이도록, 알림이 뜰 때마다
	// popover를 다시 띄워 가장 위로 올린다.
	useEffect(() => {
		const el = toastRef.current;
		if (!toastState || !el) return;
		if (el.matches(":popover-open")) el.hidePopover();
		el.showPopover();
		const timer = window.setTimeout(
			() => setToastState(null),
			toastState.kind === "error" ? 6000 : 3000,
		);
		return () => window.clearTimeout(timer);
	}, [toastState]);

	function closeConfirm(ok: boolean) {
		confirmState?.resolve(ok);
		setConfirmState(null);
	}

	const value = useMemo<Feedback>(
		() => ({ toast, confirm, confirmLeave, setDirty }),
		[toast, confirm, confirmLeave, setDirty],
	);

	return (
		<FeedbackContext.Provider value={value}>
			{children}
			{confirmState && (
				<Modal title={confirmState.title} small onClose={() => closeConfirm(false)}>
					<p className={ui.confirmMessage}>{confirmState.message}</p>
					<div className={ui.actions}>
						<button type="button" className={ui.btn} autoFocus onClick={() => closeConfirm(false)}>
							{confirmState.cancelLabel ?? "취소"}
						</button>
						<button
							type="button"
							className={`${ui.btn} ${confirmState.danger ? ui.dangerSolid : ui.primary}`}
							onClick={() => closeConfirm(true)}
						>
							{confirmState.confirmLabel}
						</button>
					</div>
				</Modal>
			)}
			<div ref={toastRef} popover="manual" className={ui.toasts} role="status" aria-live="polite">
				{toastState && (
					<div className={`${ui.toast} ${toastState.kind === "error" ? ui.toastError : ""}`}>
						<i
							className={`fas ${toastState.kind === "error" ? "fa-exclamation-triangle" : "fa-check-circle"}`}
						/>
						{toastState.message}
					</div>
				)}
			</div>
		</FeedbackContext.Provider>
	);
}
