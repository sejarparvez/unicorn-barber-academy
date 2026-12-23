export type GalleryImage = {
	id: string;
	src: string;
	title: string;
	alt: string;
	width: number;
	height: number;
};

export type AdminGalleryImage = GalleryImage & {
	position: number;
	hidden: boolean;
};
