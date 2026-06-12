import React, { FC, useCallback, useState } from 'react';
import { useDrag } from 'react-dnd';
import { addBuffer, TileType } from '../../../features/ui/uiSlice';
import { useAppDispatch, useDBEffect } from '../../hooks';

interface Props {
  ticker?: string;
  cat?: string;
  size?: number;
  inset?: string|number;
  disableClick?: boolean;
  disableDrag?: boolean;
  remove?: (e: React.MouseEvent) => void;
}

export const Icon: FC<Props> = ({
  ticker = 'XXX',
  cat: catProp = undefined,
  inset,
  size = 48,
  disableClick = false,
  disableDrag = false,
  remove,
  children
}) => {
  const dispatch = useAppDispatch();
  const [cat, setCat] = useState<string|undefined>(catProp);
  const openBuffer = useCallback(() => {
    if(cat === 'bui') {
      dispatch(addBuffer({c:TileType.BUI, a: ticker}))
    } else {
      dispatch(addBuffer({c:TileType.MAT, a: ticker}))
    }
  }, [cat, dispatch, ticker])
  const [, drag] = useDrag(() => ({
    type: cat === 'bui' ? 'BUILDING' : 'MATERIAL',
    item: () => disableDrag ? null : { ticker },
    collect: monitor => ({
      isDragging: monitor.isDragging(),
    })
  }), [cat, ticker]);
  useDBEffect(async db => {
    if(!cat) {
      console.log('should be looking up cat');
      const mat = await db.getFromIndex('materials', 'ticker', ticker);
      setCat(mat?.CategoryName);
    }
  }, [])

  return (
    <div ref={drag} onClick={() => !disableClick && openBuffer()} className={`icon--${cat?.replace(' ', '-').replace(/[()]/g, '')}`} style={{width:`${size}px`,height:`${size}px`,fontSize:`${size*.33}px`,cursor:!disableClick ? 'pointer' : ''}}>
      {ticker}
      {inset && <span className={'inset'}>{inset}</span>}
      {remove && <span className={'remove'} onClick={e => {
        e.stopPropagation();
        remove(e)
      }}>x</span>}
    </div>
  );
}
