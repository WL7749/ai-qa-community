# backend/crud.py
from sqlalchemy.orm import Session
from sqlalchemy import or_
from models import User, Question, Answer, Vote, Favorite, KnowledgeFile, Tag, QuestionTag
from fastapi import HTTPException

# ====== 用户相关 ======
def get_user_by_username(db: Session, username: str):
    return db.query(User).filter(User.username == username).first()

def create_user(db: Session, username: str, password_hash: str):
    user = User(username=username, password_hash=password_hash)
    db.add(user)
    db.commit()
    db.refresh(user)
    return user

def get_current_user_data(db: Session, user_id: int):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(404, "User not found")
    return {
        "id": user.id,
        "username": user.username,
        "questions": [{"id": q.id, "title": q.title} for q in user.questions],
        "answers": [{"id": a.id, "content": a.content} for a in user.answers],
        "favorites": [{"answer": {"id": f.answer.id, "content": f.answer.content}} for f in user.favorites]
    }

# ====== 问题相关 ======
def create_question(db: Session, title: str, content: str, user_id: int):
    question = Question(title=title, content=content, user_id=user_id)
    db.add(question)
    db.commit()
    db.refresh(question)
    return question

def get_question(db: Session, qid: int):
    question = db.query(Question).filter(Question.id == qid).first()
    if not question:
        raise HTTPException(404, "Question not found")
    return question

def search_questions(db: Session, keyword: str = None):
    query = db.query(Question)
    if keyword:
        query = query.filter(or_(Question.title.ilike(f"%{keyword}%"), Question.content.ilike(f"%{keyword}%")))
    return query.order_by(Question.created_at.desc()).all()

# ====== 回答相关 ======
def create_answer(db: Session, qid: int, content: str, user_id: int = None, is_ai: bool = False):
    answer = Answer(content=content, question_id=qid, user_id=user_id, is_ai=is_ai)
    db.add(answer)
    db.commit()
    db.refresh(answer)
    return answer

def get_answers_by_question(db: Session, qid: int):
    return db.query(Answer).filter(Answer.question_id == qid).all()

# ====== 点赞相关 ======
def vote_answer(db: Session, user_id: int, answer_id: int):
    existing = db.query(Vote).filter(Vote.user_id==user_id, Vote.answer_id==answer_id).first()
    if existing:
        raise HTTPException(400, "Already voted")
    vote = Vote(user_id=user_id, answer_id=answer_id)
    db.add(vote)
    db.commit()
    return vote

# ====== 收藏相关 ======
def favorite_answer(db: Session, user_id: int, answer_id: int):
    existing = db.query(Favorite).filter(Favorite.user_id==user_id, Favorite.answer_id==answer_id).first()
    if existing:
        raise HTTPException(400, "Already favorited")
    fav = Favorite(user_id=user_id, answer_id=answer_id)
    db.add(fav)
    db.commit()
    return fav

# ====== 知识库相关 ======
def upload_knowledge_file(db: Session, filename: str, filepath: str):
    kf = KnowledgeFile(filename=filename, filepath=filepath)
    db.add(kf)
    db.commit()
    db.refresh(kf)
    return kf

def delete_knowledge_file(db: Session, file_id: int):
    kf = db.query(KnowledgeFile).filter(KnowledgeFile.id==file_id).first()
    if not kf:
        raise HTTPException(404, "Knowledge file not found")
    # 删除本地文件
    import os
    if os.path.exists(kf.filepath):
        os.remove(kf.filepath)
    db.delete(kf)
    db.commit()
    return True

# ====== 标签相关 ======
def create_tag(db: Session, name: str):
    tag = db.query(Tag).filter(Tag.name==name).first()
    if tag:
        return tag
    tag = Tag(name=name)
    db.add(tag)
    db.commit()
    db.refresh(tag)
    return tag

def assign_tag_to_question(db: Session, question_id: int, tag_id: int):
    qt = db.query(QuestionTag).filter(QuestionTag.question_id==question_id, QuestionTag.tag_id==tag_id).first()
    if qt:
        return qt
    qt = QuestionTag(question_id=question_id, tag_id=tag_id)
    db.add(qt)
    db.commit()
    return qt