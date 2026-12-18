// Type declarations for window.processingAPI
export { }

declare global {
    interface Sketch {
        id: string;
        name: string;
        createdAt: number;
        updatedAt: number;
    }

    interface BinItem {
        id: string;
        type: 'sketch' | 'variant';
        name: string;
        sketchId?: string;
        deletedAt: number;
    }

    interface Window {
        processingAPI: {
            checkInstalled: () => Promise<{ installed: boolean; path?: string; error?: string }>
            runSketch: (code: string, name: string) => Promise<{ success: boolean; message?: string; error?: string }>
            stopSketch: () => Promise<{ success: boolean; stopped: boolean }>
            onOutput: (callback: (event: any, data: { type: string; data: string }) => void) => void
            removeOutputListener: () => void
            checkLibrary: (libName: string) => Promise<boolean>
            openLibraryFolder: () => Promise<void>

            // Sketchbook file management
            getSketches: () => Promise<{ success: boolean; sketches: Sketch[]; error?: string }>
            createSketch: (name: string) => Promise<{ success: boolean; sketch?: Sketch; error?: string }>
            saveSketch: (id: string, code: string) => Promise<{ success: boolean; error?: string }>
            loadSketch: (id: string) => Promise<{ success: boolean; code?: string; error?: string }>
            deleteSketch: (id: string) => Promise<{ success: boolean; error?: string }>
            renameSketch: (oldId: string, newName: string) => Promise<{ success: boolean; newId?: string; error?: string }>

            // Variant stash management
            getVariants: (sketchId: string) => Promise<{ success: boolean; variants: any[]; error?: string }>
            stageVariant: (sketchId: string, name?: string) => Promise<{ success: boolean; variant?: any; error?: string }>
            loadVariant: (sketchId: string, variantId: string) => Promise<{ success: boolean; code?: string; error?: string }>
            saveVariant: (sketchId: string, variantId: string, code: string) => Promise<{ success: boolean; error?: string }>
            deleteVariant: (sketchId: string, variantId: string) => Promise<{ success: boolean; error?: string }>
            renameVariant: (sketchId: string, variantId?: string, newName?: string) => Promise<{ success: boolean; error?: string }>
            restoreVariant: (sketchId: string, variantId: string) => Promise<{ success: boolean; error?: string }>
            showItemInFolder: (sketchId: string, itemId?: string) => Promise<{ success: boolean; error?: string }>

            // Recycle bin
            getBinItems: () => Promise<{ success: boolean; items: BinItem[]; error?: string }>
            restoreBinItem: (id: string, type: BinItem['type']) => Promise<{ success: boolean; error?: string }>
            permanentDeleteBinItem: (id: string, type: BinItem['type']) => Promise<{ success: boolean; error?: string }>
            emptyBin: () => Promise<{ success: boolean; error?: string }>

            // Starred sketches
            getStarredSketches: () => Promise<{ success: boolean; starred: string[]; error?: string }>
            toggleStarSketch: (sketchId: string) => Promise<{ success: boolean; starred: string[]; isStarred: boolean; error?: string }>
        }
    }
}
