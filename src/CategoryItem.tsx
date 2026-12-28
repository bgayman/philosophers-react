import React from 'react';
import TintedImage from './TintedImage';
import theme from './theme';
import { getColorPairsForUUID } from './colorForUUID';
import { NavLink } from 'react-router-dom';
import { categorySlug } from './categorySlug';

interface Category {
    id?: string | null | undefined;
    description: string;
    name: string;
    images: CatgeoryImage;
}

interface CatgeoryImage {
    banner800x600: string;
}

interface CategoryItemProps {
    category: Category;
    imageWidth?: string;
    imageHeight?: string;
    hideDescription?: boolean;
}

const CategoryItem: React.FC<CategoryItemProps> = ({
    category,
    imageWidth = '60px',
    imageHeight = '60px',
    hideDescription = false }) => {
    const colorPair = getColorPairsForUUID(category.id ?? "")
    const slug = categorySlug(category.name);
    return (
        <NavLink to={`/category/${slug || category.id || ''}`} style={{
            textDecoration: 'none',
            color: theme.textPrimary,
        }}>
            <div style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '4px',
                width: '100%',
            }}>

                <div style={{
                    backgroundColor: colorPair[0],
                    borderRadius: '20px',
                    overflow: 'hidden',
                }}>
                    <TintedImage
                        src={`https://philosophersapi.com${category.images.banner800x600}`}
                        tintColor={colorPair[1]}
                        width={imageWidth}
                        height={imageHeight}
                    />
                </div>
                <div style={{
                    fontWeight: 600,
                    fontSize: '1.2em',
                    color: theme.textPrimary,
                    opacity: 0.85,
                }}>
                    {category.name}
                </div>
                {!hideDescription && <div style={{
                    textAlign: 'center',
                    fontSize: '0.82em',
                    lineHeight: 1.35,
                    color: theme.textPrimary,
                    opacity: 0.62,
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    width: '100%',
                }}>
                    {category.description}
                </div>}
            </div>
        </NavLink>
    );
};

export default CategoryItem;