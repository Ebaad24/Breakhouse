export type ExtraItemName = string;

export type ExtraMenuItem = {
	id: string;
	name: ExtraItemName;
	price: number;
	isDeleted?: boolean;
};
