import { serializeProject } from '../utils/projectSerialization';
import { validateProjectFile } from '../utils/projectValidation';
import type {
    ProjectFile,
    EngineeringNode,
    EngineeringEdge,
} from '../types/project';

export default function useProjectFiles() {
    const saveProject = (
        project: ProjectFile,
        nodes: EngineeringNode[],
        edges: EngineeringEdge[],
    ) => {
        const fullProject = serializeProject(project, nodes, edges);

        const dataStr = "data:text/json;charset=utf-8," +
            encodeURIComponent(JSON.stringify(fullProject, null, 2));

        const downloadAnchor = document.createElement('a');
        downloadAnchor.setAttribute('href', dataStr);
        downloadAnchor.setAttribute(
            'download',
            `${project.projectName.toLowerCase().replace(/\s+/g, '_')}.json`
        );

        document.body.appendChild(downloadAnchor);
        downloadAnchor.click();
        downloadAnchor.remove();
    };

    const loadProjectFile = (
        file: File,
        onLoad: (project: ProjectFile) => void,
    ) => {
        const fileReader = new FileReader();

        fileReader.readAsText(file, 'UTF-8');

        fileReader.onload = (event) => {
            try {
                const parsed: unknown = JSON.parse(event.target?.result as string);
                const result = validateProjectFile(parsed);

                if (!result.success) {
                    console.error('Invalid project file:', result.error.issues);
                    alert('Invalid project file.');
                    return;
                }

                onLoad(result.data);
            } catch (err) {
                console.error('Failed to read project file:', err);
                alert('Invalid project JSON file.');
            }
        };

        fileReader.onerror = () => {
            alert('Failed to read project file.');
        };
    };

    return { saveProject, loadProjectFile };
}