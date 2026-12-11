const panels=[...document.querySelectorAll(".step-panel")];
if(panels.length){
 let step=0; const back=document.getElementById("back"),next=document.getElementById("next"),label=document.getElementById("stepLabel"),status=document.getElementById("status");
 const show=()=>{panels.forEach((p,i)=>p.classList.toggle("active",i===step));back.disabled=step===0;next.textContent=step===4?"Pay ₹199 & create page":"Continue →";label.textContent=`Step ${step+1} of 5`;status.textContent="";};
 back.onclick=()=>{if(step>0){step--;show();}};
 next.onclick=async()=>{if(step===0&&!document.getElementById("starName").value.trim()){status.textContent="Please enter their name.";return;}
 if(step===2&&!document.querySelector(".reason")?.value.trim()){status.textContent="Add at least one reason.";return;}
 if(step<4){step++;show();return;} await payAndCreate();};
 const reasons=document.getElementById("reasons"),add=document.getElementById("addReason"),count=document.getElementById("reasonCount");
 add.onclick=()=>{if(reasons.children.length>=50)return;const input=document.createElement("input");input.className="reason";input.maxLength=120;input.placeholder="Another reason…";reasons.append(input);count.textContent=`${reasons.children.length} / 50 reasons`;};
 document.querySelectorAll(".cake-option").forEach(el=>el.onclick=()=>{document.querySelectorAll(".cake-option").forEach(x=>x.classList.remove("selected"));el.classList.add("selected");el.querySelector("input").checked=true;});
 document.getElementById("letter").oninput=e=>document.getElementById("letterCount").textContent=e.target.value.length;
 document.getElementById("photos").onchange=e=>{const files=[...e.target.files];if(files.length>5){status.textContent="Please choose up to 5 photos.";e.target.value="";return;}if(files.some(f=>f.size>5*1024*1024)){status.textContent="Each photo must be under 5 MB.";e.target.value="";return;}const box=document.getElementById("photoPreview");box.innerHTML="";files.forEach(f=>{const img=document.createElement("img");img.src=URL.createObjectURL(f);box.append(img);});};
 async function payAndCreate(){
  if(!window.Razorpay){status.textContent="Payment checkout could not load. Check your internet connection.";return;}
  next.disabled=true;status.textContent="Preparing secure checkout…";
  try{
   const starName=document.getElementById("starName").value.trim();
   const orderRes=await fetch("/api/create-order",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({starName})});
   const order=await orderRes.json();if(!orderRes.ok)throw new Error(order.error||"Could not start payment.");
   const options={key:order.keyId,amount:order.amount,currency:order.currency,name:"Our Love Story",description:"Personalised birthday surprise page",order_id:order.orderId,
    theme:{color:"#c85f82"},
    handler:async response=>{
     try{
      const fd=new FormData();fd.append("razorpay_order_id",response.razorpay_order_id);fd.append("razorpay_payment_id",response.razorpay_payment_id);fd.append("razorpay_signature",response.razorpay_signature);
      fd.append("starName",starName);fd.append("age",document.getElementById("age").value);fd.append("birthday",document.getElementById("birthday").value);
      fd.append("cake",document.querySelector('input[name="cake"]:checked').value);fd.append("letter",document.getElementById("letter").value);
      [...reasons.querySelectorAll("input")].forEach((el,i)=>fd.append(`reason${i}`,el.value));
      const photos=[...document.getElementById("photos").files];photos.forEach((f,i)=>{fd.append("photos",f);fd.append(`caption${i}`,"");});
      const verify=await fetch("/api/verify-payment",{method:"POST",body:fd});const result=await verify.json();if(!verify.ok)throw new Error(result.error||"Payment verification failed.");
      document.querySelector("main").innerHTML=`<section class="expired"><div style="font-size:60px">💗</div><h1>Your surprise is ready!</h1><p>Payment verified. Copy this private link and send it to your special person.</p><p><a href="${result.url}">${result.url}</a></p><button class="primary" id="copyLink">Copy surprise link</button><p id="copied"></p></section>`;
      document.getElementById("copyLink").onclick=async()=>{await navigator.clipboard.writeText(result.url);document.getElementById("copied").textContent="Link copied!";};
     }catch(err){status.textContent=err.message;next.disabled=false;}
    },
    modal:{ondismiss:()=>{status.textContent="Checkout closed. You can try again.";next.disabled=false;}}
   };
   new Razorpay(options).open();status.textContent="";
  }catch(err){status.textContent=err.message;next.disabled=false;}
 }
 show();
}