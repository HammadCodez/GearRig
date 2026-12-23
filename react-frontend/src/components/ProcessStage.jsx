export default function ProcessStage({num, heading, desc}){
    return(
        <>

        <div className="process-stage-container"> 
            <div className="process-stage-num">{num}</div>
            <div className="process-stage-content">
                <div className="process-stage-heading">{heading}</div>
                <div className="process-stage-desc">{desc}</div>
            </div>
        </div>
        
        </>
    );
}