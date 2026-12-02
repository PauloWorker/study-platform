import { empty, type StudyData } from "./model.js";
import { validate } from "./validation.js";

export interface StudyRepository {
	read(): Promise<StudyData>;
	change(update: (data: StudyData) => void): Promise<StudyData>;
	close(): void;
}

export function localRepository(): Promise<StudyRepository> {
	return new Promise((resolve, reject) => {
		const opening = indexedDB.open("study.planning", 1);
		opening.onupgradeneeded = () => {
			opening.result.createObjectStore("workspace").put(empty(), "current");
		};
		opening.onerror = () => reject(opening.error);
		opening.onblocked = () =>
			reject(new Error("Feche outras abas do Caderno e recarregue."));
		opening.onsuccess = () => {
			const db = opening.result;
			db.onversionchange = () => db.close();
			const use = (update?: (data: StudyData) => void) =>
				new Promise<StudyData>((done, fail) => {
					const tx = db.transaction(
						"workspace",
						update ? "readwrite" : "readonly",
					);
					const store = tx.objectStore("workspace");
					const request = store.get("current");
					let result: StudyData;
					let failure: unknown;
					request.onsuccess = () => {
						try {
							const data = validate(request.result);
							if (update) {
								const revision = data.revision;
								update(data);
								data.revision = revision + 1;
								result = validate(data);
								store.put(result, "current");
							} else result = data;
						} catch (error) {
							failure = error;
							tx.abort();
						}
					};
					tx.oncomplete = () => done(result);
					tx.onabort = () =>
						fail(
							failure ??
								tx.error ??
								new Error("Não foi possível salvar os dados."),
						);
				});
			resolve({
				read: () => use(),
				change: (update) => use(update),
				close: () => db.close(),
			});
		};
	});
}
