import { useEffect, useId, useRef, type ReactNode } from "react";
import ui from "./ui.module.scss";

interface ModalProps {
	title: string;
	onClose: () => void;
	small?: boolean;
	children: ReactNode;
}

/**
 * 네이티브 <dialog> 기반 모달 — 포커스 가두기와 배경 비활성화를 브라우저가
 * 처리한다. 부모가 조건부로 렌더링하면 열리고, 언마운트하면 닫힌다.
 */
export function Modal({ title, onClose, small, children }: ModalProps) {
	const ref = useRef<HTMLDialogElement>(null);
	const titleId = useId();

	useEffect(() => {
		const dialog = ref.current;
		if (dialog && !dialog.open) dialog.showModal();
		return () => dialog?.close();
	}, []);

	return (
		<dialog
			ref={ref}
			className={`${ui.modal} ${small ? ui.modalSmall : ""}`}
			aria-labelledby={titleId}
			onKeyDown={(e) => {
				// 브라우저가 곧바로 닫아버리지 않고, 닫을지 말지를 부모가 정하게 한다.
				if (e.key === "Escape") {
					e.preventDefault();
					onClose();
				}
			}}
			onCancel={(e) => {
				if (e.target !== e.currentTarget) return;
				e.preventDefault();
				onClose();
			}}
		>
			<div className={ui.modalHead}>
				<h2 id={titleId}>{title}</h2>
				<button type="button" className={ui.iconBtn} onClick={onClose} aria-label="닫기">
					<i className="fas fa-times" />
				</button>
			</div>
			<div className={ui.modalBody}>{children}</div>
		</dialog>
	);
}
