import React from "react";
import { PLACEHOLDER_COVER } from "../api/api";
export default function ReleaseCard({song,onPlay}){const handleImgError=e=>{if(e.currentTarget.src!==PLACEHOLDER_COVER)e.currentTarget.src=PLACEHOLDER_COVER};return <div className="release-card" onClick={onPlay}><img src={song.image||PLACEHOLDER_COVER} alt={song.title} onError={handleImgError}/><div className="release-info"><h3>{song.title}</h3><p>{song.artist}</p></div><button className="release-play" onClick={e=>{e.stopPropagation();onPlay()}}>▶</button></div>}
