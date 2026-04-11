import os
import shutil
from datetime import datetime, timedelta

from fastapi import FastAPI, Depends, HTTPException, UploadFile, File, Body
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from jose import JWTError, jwt
from sqlalchemy.orm import Session
from sqlalchemy import or_

import os
import json
from dotenv import load_dotenv
from openai import OpenAI
from fastapi import Body
from fastapi.responses import StreamingResponse

from database import SessionLocal, engine, Base
from models import (
    User,
    Question,
    Answer,
    Vote,
    Favorite,
    KnowledgeFile,
    Comment,
    QuestionFavorite,
    QuestionLike,
)

load_dotenv()

deepseek_client = OpenAI(
    api_key=os.getenv("DEEPSEEK_API_KEY"),
    base_url="https://api.deepseek.com"
)

Base.metadata.create_all(bind=engine)

app = FastAPI(title="AI 智能问答社区")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

SECRET_KEY = os.getenv("SECRET_KEY", "secret123")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="login")

UPLOAD_DIR = "uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)):
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        username = payload.get("sub")
        if not username:
            raise HTTPException(status_code=401, detail="无效认证")
    except JWTError:
        raise HTTPException(status_code=401, detail="Token 无效")

    user = db.query(User).filter(User.username == username).first()
    if not user:
        raise HTTPException(status_code=404, detail="用户不存在")
    return user


@app.post("/register")
def register(
    data: dict = Body(...),
    db: Session = Depends(get_db)
):
    username = (data.get("username") or "").strip()
    password = (data.get("password") or "").strip()

    if not username or not password:
        raise HTTPException(status_code=400, detail="用户名和密码不能为空")

    existing_user = db.query(User).filter(User.username == username).first()
    if existing_user:
        raise HTTPException(status_code=400, detail="用户名已存在")

    user = User(username=username, password_hash=password)
    db.add(user)
    db.commit()
    db.refresh(user)
    return {"msg": "注册成功"}


@app.post("/login")
def login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = db.query(User).filter(User.username == form_data.username).first()
    if not user or user.password_hash != form_data.password:
        raise HTTPException(status_code=401, detail="用户名或密码错误")

    expire = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    token = jwt.encode(
        {"sub": user.username, "exp": expire},
        SECRET_KEY,
        algorithm=ALGORITHM
    )
    return {"access_token": token, "token_type": "bearer"}


@app.get("/users/me")
def get_me(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return {
        "id": current_user.id,
        "username": current_user.username,
        "questions": [
            {"id": q.id, "content": q.content, "created_at": q.created_at}
            for q in current_user.questions
        ],
        "answers": [
            {"id": a.id, "content": a.content, "created_at": a.created_at}
            for a in current_user.answers
        ],
        "favorites": [
            {
                "id": fav.id,
                "answer": {
                    "id": fav.answer.id,
                    "content": fav.answer.content
                }
            }
            for fav in current_user.favorites if fav.answer
        ]
    }


@app.post("/questions")
def create_question(
    data: dict = Body(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    content = (data.get("content") or "").strip()

    if not content:
        raise HTTPException(status_code=400, detail="问题内容不能为空")

    auto_title = content[:20] + ("..." if len(content) > 20 else "")

    question = Question(
        title=auto_title,
        content=content,
        user_id=current_user.id
    )
    db.add(question)
    db.commit()
    db.refresh(question)

    return {
        "id": question.id,
        "title": question.title,
        "content": question.content,
        "created_at": question.created_at,
        "user_id": question.user_id
    }


@app.get("/questions")
def list_questions(db: Session = Depends(get_db), keyword: str = None):
    query = db.query(Question)

    if keyword:
        query = query.filter(
            or_(
                Question.title.ilike(f"%{keyword}%"),
                Question.content.ilike(f"%{keyword}%")
            )
        )

    questions = query.order_by(Question.created_at.desc()).all()

    return [
        {
            "id": q.id,
            "title": q.title,
            "content": q.content,
            "created_at": q.created_at,
            "user_id": q.user_id,
            "username": q.user.username if q.user else "匿名用户",
            "answer_count": len(q.answers),
            "like_count": len(q.likes),
            "comment_count": len(q.comments),
            "favorite_count": len(q.favorites),
            "comments": [
                {
                    "id": c.id,
                    "content": c.content,
                    "created_at": c.created_at,
                    "username": c.user.username if c.user else "未知用户"
                }
                for c in q.comments
            ]
        }
        for q in questions
    ]


@app.get("/questions/{qid}")
def get_question_detail(qid: int, db: Session = Depends(get_db)):
    question = db.query(Question).filter(Question.id == qid).first()
    if not question:
        raise HTTPException(status_code=404, detail="问题不存在")

    return {
        "id": question.id,
        "title": question.title,
        "content": question.content,
        "created_at": question.created_at,
        "username": question.user.username if question.user else "匿名用户",
        "answer_count": len(question.answers),
        "like_count": len(question.likes),
        "comment_count": len(question.comments),
        "favorite_count": len(question.favorites),
        "comments": [
            {
                "id": c.id,
                "content": c.content,
                "created_at": c.created_at,
                "username": c.user.username if c.user else "未知用户"
            }
            for c in question.comments
        ],
        "answers": sorted(
    [
        {
            "id": a.id,
            "content": a.content,
            "is_ai": a.is_ai,
            "created_at": a.created_at,
            "like_count": len(a.votes)   # ⭐ 核心
        }
        for a in question.answers
    ],
    key=lambda x: x["like_count"],   # ⭐ 按点赞排序
    reverse=True                     # ⭐ 从高到低
)}


@app.get("/knowledge")
def list_knowledge_files(db: Session = Depends(get_db)):
    files = db.query(KnowledgeFile).order_by(KnowledgeFile.created_at.desc()).all()
    return [
        {
            "id": f.id,
            "filename": f.filename,
            "filepath": f.filepath,
            "created_at": f.created_at,
        }
        for f in files
    ]


@app.post("/questions/{qid}/comments")
def create_comment(
    qid: int,
    data: dict = Body(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    question = db.query(Question).filter(Question.id == qid).first()
    if not question:
        raise HTTPException(status_code=404, detail="问题不存在")

    content = (data.get("content") or "").strip()
    if not content:
        raise HTTPException(status_code=400, detail="评论内容不能为空")

    comment = Comment(
        content=content,
        question_id=qid,
        user_id=current_user.id
    )
    db.add(comment)
    db.commit()
    db.refresh(comment)

    return {
        "msg": "评论成功",
        "comment": {
            "id": comment.id,
            "content": comment.content,
            "created_at": comment.created_at,
            "username": current_user.username
        }
    }


@app.post("/questions/{qid}/favorite")
def favorite_question(
    qid: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    question = db.query(Question).filter(Question.id == qid).first()
    if not question:
        raise HTTPException(status_code=404, detail="问题不存在")

    existing = db.query(QuestionFavorite).filter(
        QuestionFavorite.user_id == current_user.id,
        QuestionFavorite.question_id == qid
    ).first()

    if existing:
        raise HTTPException(status_code=400, detail="你已经收藏过这个问题了")

    favorite = QuestionFavorite(
        user_id=current_user.id,
        question_id=qid
    )
    db.add(favorite)
    db.commit()

    return {"msg": "收藏成功"}


@app.post("/questions/{qid}/like")
def like_question(
    qid: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    question = db.query(Question).filter(Question.id == qid).first()
    if not question:
        raise HTTPException(status_code=404, detail="问题不存在")

    existing = db.query(QuestionLike).filter(
        QuestionLike.user_id == current_user.id,
        QuestionLike.question_id == qid
    ).first()

    if existing:
        raise HTTPException(status_code=400, detail="你已经点赞过这个问题了")

    like = QuestionLike(
        user_id=current_user.id,
        question_id=qid
    )
    db.add(like)
    db.commit()

    return {"msg": "点赞成功"}


@app.post("/questions/{qid}/answers")
def create_answer(
    qid: int,
    data: dict = Body(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    question = db.query(Question).filter(Question.id == qid).first()
    if not question:
        raise HTTPException(status_code=404, detail="问题不存在")

    content = (data.get("content") or "").strip()
    use_ai = data.get("use_ai", False)

    if use_ai:
        api_key = os.getenv("DEEPSEEK_API_KEY")
        if not api_key:
            raise HTTPException(status_code=500, detail="未配置 DEEPSEEK_API_KEY")

        # 这里先给一个占位逻辑，你后面可以替换成真实 DeepSeek 调用
        content = f"AI 回答：关于“{question.content}”的智能分析结果。"
        answer = Answer(
            content=content,
            question_id=qid,
            user_id=None,
            is_ai=True
        )
    else:
        if not content:
            raise HTTPException(status_code=400, detail="回答内容不能为空")

        answer = Answer(
            content=content,
            question_id=qid,
            user_id=current_user.id,
            is_ai=False
        )

    db.add(answer)
    db.commit()
    db.refresh(answer)

    return {
        "id": answer.id,
        "content": answer.content,
        "is_ai": answer.is_ai,
        "created_at": answer.created_at
    }


@app.post("/questions/{qid}/answers/stream")
def stream_ai_answer(
    qid: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    question = db.query(Question).filter(Question.id == qid).first()
    if not question:
        raise HTTPException(status_code=404, detail="问题不存在")

    if not os.getenv("DEEPSEEK_API_KEY"):
        raise HTTPException(status_code=500, detail="未配置 DEEPSEEK_API_KEY")

    def event_generator():
        full_content = ""

        try:
            stream = deepseek_client.chat.completions.create(
                model="deepseek-chat",
                messages=[
                    {
                        "role": "system",
                        "content": "你是一个专业、清晰、简洁的 AI 问答社区助手，请直接回答用户问题。"
                    },
                    {
                        "role": "user",
                        "content": question.content
                    }
                ],
                stream=True,
            )

            for chunk in stream:
                delta = ""
                if chunk.choices and chunk.choices[0].delta:
                    delta = chunk.choices[0].delta.content or ""

                if delta:
                    full_content += delta
                    yield f"data: {json.dumps({'type': 'token', 'content': delta}, ensure_ascii=False)}\n\n"

            # 流式完成后，把完整回答存进数据库
            answer = Answer(
                content=full_content,
                question_id=qid,
                user_id=None,
                is_ai=True
            )
            db.add(answer)
            db.commit()
            db.refresh(answer)

            yield f"data: {json.dumps({'type': 'done', 'answer_id': answer.id, 'content': full_content}, ensure_ascii=False)}\n\n"

        except Exception as e:
            yield f"data: {json.dumps({'type': 'error', 'message': str(e)}, ensure_ascii=False)}\n\n"

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream"
    )


@app.post("/answers/{aid}/vote")
def vote_answer(
    aid: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    answer = db.query(Answer).filter(Answer.id == aid).first()
    if not answer:
        raise HTTPException(status_code=404, detail="回答不存在")

    existing = db.query(Vote).filter(
        Vote.user_id == current_user.id,
        Vote.answer_id == aid
    ).first()

    if existing:
        raise HTTPException(status_code=400, detail="你已经点过赞了")

    vote = Vote(user_id=current_user.id, answer_id=aid)
    db.add(vote)
    db.commit()

    return {"msg": "点赞成功"}


@app.post("/answers/{aid}/favorite")
def favorite_answer(
    aid: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    answer = db.query(Answer).filter(Answer.id == aid).first()
    if not answer:
        raise HTTPException(status_code=404, detail="回答不存在")

    existing = db.query(Favorite).filter(
        Favorite.user_id == current_user.id,
        Favorite.answer_id == aid
    ).first()

    if existing:
        raise HTTPException(status_code=400, detail="你已经收藏过这个回答了")

    fav = Favorite(user_id=current_user.id, answer_id=aid)
    db.add(fav)
    db.commit()

    return {"msg": "收藏成功"}


@app.post("/knowledge/upload")
def upload_knowledge(file: UploadFile = File(...), db: Session = Depends(get_db)):
    file_path = os.path.join(UPLOAD_DIR, file.filename)

    with open(file_path, "wb") as f:
        shutil.copyfileobj(file.file, f)

    kf = KnowledgeFile(filename=file.filename, filepath=file_path)
    db.add(kf)
    db.commit()
    db.refresh(kf)

    return {"msg": "上传成功", "file_id": kf.id}


@app.delete("/knowledge/{kid}")
def delete_knowledge(kid: int, db: Session = Depends(get_db)):
    kf = db.query(KnowledgeFile).filter(KnowledgeFile.id == kid).first()
    if not kf:
        raise HTTPException(status_code=404, detail="知识库文件不存在")

    if os.path.exists(kf.filepath):
        os.remove(kf.filepath)

    db.delete(kf)
    db.commit()
    return {"msg": "删除成功"}